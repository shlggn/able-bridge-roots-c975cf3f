import * as React from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { PageLayout } from "@/components/PageLayout"
import { EmptyState } from "@/components/EmptyState"
import { MentorCard, MentorCardSkeleton } from "@/components/discover/MentorCard"
import { useSavedMentors, type MentorCardData } from "@/hooks/useDiscover"
import { Heart } from "lucide-react"

export default function SavedMentors() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const { savedIds, toggleSave } = useSavedMentors()
  const [mentors, setMentors] = React.useState<MentorCardData[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!user || savedIds.size === 0) {
      setMentors([])
      setLoading(false)
      return
    }

    async function load() {
      const ids = Array.from(savedIds)
      const { data: mps } = await supabase
        .from("mentor_profiles")
        .select("user_id, username, headline, bio, community_statement, avatar_url, location, timezone, languages, accessibility_offerings, response_time, verified, completeness_score, total_sessions, average_rating, review_count, created_at")
        .in("user_id", ids)

      if (!mps || mps.length === 0) {
        setMentors([])
        setLoading(false)
        return
      }

      // Get profile info
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, expertise_areas, disability_types, disability_visibility")
        .in("id", ids)

      // Get services
      const { data: services } = await supabase
        .from("services")
        .select("mentor_id, is_free, price_usd")
        .in("mentor_id", ids)
        .eq("is_active", true)
        .eq("is_draft", false)

      const profileMap = new Map((profiles || []).map(p => [p.id, p]))
      const serviceMap = new Map<string, { hasFree: boolean; lowest: number | null }>()
      for (const s of services || []) {
        const prev = serviceMap.get(s.mentor_id) || { hasFree: false, lowest: null }
        if (s.is_free) prev.hasFree = true
        else if (s.price_usd !== null) {
          const p = Number(s.price_usd)
          if (prev.lowest === null || p < prev.lowest) prev.lowest = p
        }
        serviceMap.set(s.mentor_id, prev)
      }

      const merged: MentorCardData[] = mps.map(mp => {
        const prof = profileMap.get(mp.user_id)
        const svc = serviceMap.get(mp.user_id)
        return {
          ...mp,
          full_name: prof?.full_name || null,
          expertise_areas: prof?.expertise_areas || null,
          disability_types: prof?.disability_types || null,
          disability_visibility: prof?.disability_visibility || null,
          has_free_service: svc?.hasFree ?? false,
          lowest_price: svc?.lowest ?? null,
        } as MentorCardData
      })

      setMentors(merged)
      setLoading(false)
    }
    load()
  }, [user, savedIds])

  const hasDisability = profile?.disability_types && profile.disability_types.length > 0 && profile.disability_visibility !== "private"

  const checkShared = (mentor: MentorCardData) => {
    if (!hasDisability || !profile?.disability_types) return false
    if (!mentor.disability_types || mentor.disability_visibility !== "public") return false
    return profile.disability_types.some((t: string) => mentor.disability_types!.includes(t))
  }

  return (
    <PageLayout>
      <h1 className="text-2xl font-bold text-foreground mb-6">Saved Mentors</h1>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <MentorCardSkeleton key={i} />)}
        </div>
      ) : mentors.length === 0 ? (
        <EmptyState
          icon={Heart}
          heading="No saved mentors yet"
          description="When you find a mentor you like, hit the heart icon to save them here."
          actionLabel="Browse all mentors"
          onAction={() => navigate("/discover")}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {mentors.map(m => (
            <MentorCard
              key={m.user_id}
              mentor={m}
              isSaved={savedIds.has(m.user_id)}
              onToggleSave={toggleSave}
              showSharedExperience={checkShared(m)}
            />
          ))}
        </div>
      )}
    </PageLayout>
  )
}
