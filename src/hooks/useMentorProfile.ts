import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface WorkExperience {
  title: string
  company: string
  start_year: number
  end_year: number | null
  description: string
}

export interface ExternalLink {
  id?: string
  platform: string
  url: string
  display_order: number
}

export interface MentorProfileData {
  user_id: string
  username: string
  headline: string
  bio: string
  community_statement: string
  avatar_url: string
  location: string
  timezone: string
  languages: string[]
  work_experience: WorkExperience[]
  accessibility_offerings: string[]
  max_weekly_bookings: number
  response_time: string
  mentorship_style: string
  mentee_preference: string
  verified: boolean
  completeness_score: number
  total_sessions: number
  average_rating: number | null
  review_count: number
}

const defaultProfile: Omit<MentorProfileData, "user_id" | "username"> = {
  headline: "",
  bio: "",
  community_statement: "",
  avatar_url: "",
  location: "",
  timezone: "",
  languages: [],
  work_experience: [],
  accessibility_offerings: [],
  max_weekly_bookings: 5,
  response_time: "within_24h",
  mentorship_style: "",
  mentee_preference: "",
  verified: false,
  completeness_score: 0,
  total_sessions: 0,
  average_rating: null,
  review_count: 0,
}

function generateUsername(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 30)
}

export function useMentorProfile() {
  const { user, profile } = useAuth()
  const [data, setData] = React.useState<MentorProfileData | null>(null)
  const [links, setLinks] = React.useState<ExternalLink[]>([])
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [saveStatus, setSaveStatus] = React.useState<"idle" | "saving" | "saved" | "error">("idle")
  const saveTimerRef = React.useRef<ReturnType<typeof setTimeout>>()

  const fetchProfile = React.useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data: mp } = await supabase
      .from("mentor_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single()

    if (mp) {
      const we = Array.isArray(mp.work_experience) ? mp.work_experience as unknown as WorkExperience[] : []
      setData({ ...mp, work_experience: we } as MentorProfileData)
    } else {
      // Create initial mentor profile
      const username = generateUsername(profile?.full_name || user.email?.split("@")[0] || "mentor")
      const initial = {
        user_id: user.id,
        username,
        headline: defaultProfile.headline || null,
        bio: defaultProfile.bio || null,
        community_statement: defaultProfile.community_statement || null,
        avatar_url: profile?.avatar_url || null,
        location: defaultProfile.location || null,
        timezone: defaultProfile.timezone || null,
        languages: defaultProfile.languages,
        work_experience: JSON.parse(JSON.stringify(defaultProfile.work_experience)),
        accessibility_offerings: defaultProfile.accessibility_offerings,
        max_weekly_bookings: defaultProfile.max_weekly_bookings,
        response_time: defaultProfile.response_time,
        mentorship_style: defaultProfile.mentorship_style || null,
        mentee_preference: defaultProfile.mentee_preference || null,
      }
      const { data: created, error } = await supabase
        .from("mentor_profiles")
        .insert(initial)
        .select()
        .single()
      if (created) {
        setData({ ...created, work_experience: [] } as unknown as MentorProfileData)
      } else if (error) {
        console.error("Failed to create mentor profile", error)
      }
    }

    const { data: el } = await supabase
      .from("external_profile_links")
      .select("*")
      .eq("mentor_id", user.id)
      .order("display_order")
    setLinks((el || []) as ExternalLink[])
    setLoading(false)
  }, [user, profile])

  React.useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const updateProfile = React.useCallback(
    (patch: Partial<MentorProfileData>) => {
      setData((prev) => (prev ? { ...prev, ...patch } : prev))
      // Debounced save
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      setSaveStatus("saving")
      saveTimerRef.current = setTimeout(async () => {
        if (!user) return
        setSaving(true)
        const updatePayload: Record<string, unknown> = { ...patch }
        const { error } = await supabase
          .from("mentor_profiles")
          .update(updatePayload)
          .eq("user_id", user.id)
        if (error) {
          setSaveStatus("error")
          toast.error("Couldn't save — retrying")
        } else {
          setSaveStatus("saved")
          setTimeout(() => setSaveStatus("idle"), 2000)
        }
        setSaving(false)
      }, 2000)
    },
    [user]
  )

  const saveLinks = React.useCallback(
    async (newLinks: ExternalLink[]) => {
      if (!user) return
      // Delete existing and re-insert
      await supabase.from("external_profile_links").delete().eq("mentor_id", user.id)
      if (newLinks.length > 0) {
        const toInsert = newLinks.map((l, i) => ({
          mentor_id: user.id,
          platform: l.platform,
          url: l.url,
          display_order: i,
        }))
        await supabase.from("external_profile_links").insert(toInsert)
      }
      setLinks(newLinks)
      // Trigger a profile re-save to update completeness
      const { data: refreshed } = await supabase
        .from("mentor_profiles")
        .update({ updated_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .select("completeness_score")
        .single()
      if (refreshed) {
        setData((prev) => prev ? { ...prev, completeness_score: refreshed.completeness_score } : prev)
      }
    },
    [user]
  )

  const uploadAvatar = React.useCallback(
    async (file: File): Promise<string | null> => {
      if (!user) return null
      const ext = file.name.split(".").pop()
      const path = `${user.id}/avatar.${ext}`
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true })
      if (error) {
        toast.error("Failed to upload photo")
        return null
      }
      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path)
      const url = urlData.publicUrl + "?t=" + Date.now()
      updateProfile({ avatar_url: url })
      return url
    },
    [user, updateProfile]
  )

  const removeAvatar = React.useCallback(async () => {
    if (!user) return
    const { data: files } = await supabase.storage.from("avatars").list(user.id)
    if (files && files.length > 0) {
      await supabase.storage.from("avatars").remove(files.map((f) => `${user.id}/${f.name}`))
    }
    updateProfile({ avatar_url: "" })
  }, [user, updateProfile])

  const checkUsernameAvailable = React.useCallback(
    async (username: string): Promise<boolean> => {
      if (!user) return false
      const { data: existing } = await supabase
        .from("mentor_profiles")
        .select("user_id")
        .eq("username", username)
        .neq("user_id", user.id)
        .single()
      return !existing
    },
    [user]
  )

  return {
    data,
    links,
    loading,
    saving,
    saveStatus,
    updateProfile,
    saveLinks,
    uploadAvatar,
    removeAvatar,
    checkUsernameAvailable,
    refetch: fetchProfile,
  }
}
