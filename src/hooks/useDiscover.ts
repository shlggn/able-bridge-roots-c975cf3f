import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"

export interface MentorCardData {
  user_id: string
  username: string
  headline: string | null
  bio: string | null
  community_statement: string | null
  avatar_url: string | null
  location: string | null
  timezone: string | null
  languages: string[] | null
  accessibility_offerings: string[] | null
  response_time: string | null
  verified: boolean
  completeness_score: number
  total_sessions: number
  average_rating: number | null
  review_count: number
  created_at: string
  full_name: string | null
  expertise_areas: string[] | null
  disability_types: string[] | null
  disability_visibility: string | null
  // Joined from services
  has_free_service?: boolean
  lowest_price?: number | null
}

interface UseDiscoverOptions {
  searchQuery: string
  sortBy: string
  filters: string[]
}

export function useDiscover({ searchQuery, sortBy, filters }: UseDiscoverOptions) {
  const { user } = useAuth()
  const [mentors, setMentors] = React.useState<MentorCardData[]>([])
  const [loading, setLoading] = React.useState(true)
  const [loadingMore, setLoadingMore] = React.useState(false)
  const [hasMore, setHasMore] = React.useState(true)
  const [total, setTotal] = React.useState(0)
  const pageSize = 12

  const fetchMentors = React.useCallback(async (offset: number, append: boolean) => {
    if (offset === 0) setLoading(true)
    else setLoadingMore(true)

    const { data, error } = await supabase.rpc("search_mentors", {
      search_query: searchQuery,
      sort_by: sortBy,
      page_limit: pageSize,
      page_offset: offset,
    })

    if (error) {
      console.error("Search error", error)
      if (offset === 0) setLoading(false)
      else setLoadingMore(false)
      return
    }

    const results = (data || []) as unknown as MentorCardData[]

    // Fetch cheapest service for each mentor
    if (results.length > 0) {
      const ids = results.map(m => m.user_id)
      const { data: services } = await supabase
        .from("services")
        .select("mentor_id, is_free, price_usd")
        .in("mentor_id", ids)
        .eq("is_active", true)
        .eq("is_draft", false)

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

      for (const m of results) {
        const info = serviceMap.get(m.user_id)
        m.has_free_service = info?.hasFree ?? false
        m.lowest_price = info?.lowest ?? null
      }
    }

    // Apply client-side filters
    let filtered = results
    if (filters.length > 0) {
      filtered = results.filter(m => {
        for (const f of filters) {
          if (f === "free" && !m.has_free_service) return false
          if (f === "verified" && !m.verified) return false
          // Service type filters
          const serviceTypeFilters = ["resume_review", "mock_interview", "video_chat", "job_search", "linkedin_review", "intro_call"]
          if (serviceTypeFilters.includes(f)) {
            // We'd need service type data, but for now this is a placeholder
          }
          // Expertise filters
          const expertiseFilters = ["tech", "design", "marketing", "finance", "hr", "healthcare", "creative"]
          const expertiseMap: Record<string, string[]> = {
            tech: ["Technology & Engineering", "Data & Analytics", "Product Management"],
            design: ["Design & UX"],
            marketing: ["Marketing"],
            finance: ["Finance & Accounting"],
            hr: ["HR & People"],
            healthcare: ["Healthcare"],
            creative: ["Creative Arts"],
          }
          if (expertiseFilters.includes(f)) {
            const areas = m.expertise_areas || []
            const targets = expertiseMap[f] || []
            if (!targets.some(t => areas.includes(t))) return false
          }
        }
        return true
      })
    }

    if (append) {
      setMentors(prev => [...prev, ...filtered])
    } else {
      setMentors(filtered)
    }
    setTotal(prev => append ? prev : filtered.length + (results.length === pageSize ? pageSize : 0))
    setHasMore(results.length === pageSize)
    setLoading(false)
    setLoadingMore(false)
  }, [searchQuery, sortBy, filters])

  React.useEffect(() => {
    fetchMentors(0, false)
  }, [fetchMentors])

  const loadMore = React.useCallback(() => {
    fetchMentors(mentors.length, true)
  }, [fetchMentors, mentors.length])

  return { mentors, loading, loadingMore, hasMore, total, loadMore }
}

export function useSavedMentors() {
  const { user } = useAuth()
  const [savedIds, setSavedIds] = React.useState<Set<string>>(new Set())

  React.useEffect(() => {
    if (!user) return
    supabase
      .from("saved_mentors")
      .select("mentor_id")
      .eq("mentee_id", user.id)
      .then(({ data }) => {
        if (data) setSavedIds(new Set(data.map(d => d.mentor_id)))
      })
  }, [user])

  const toggleSave = React.useCallback(async (mentorId: string) => {
    if (!user) return
    const isSaved = savedIds.has(mentorId)
    // Optimistic
    setSavedIds(prev => {
      const next = new Set(prev)
      if (isSaved) next.delete(mentorId)
      else next.add(mentorId)
      return next
    })
    if (isSaved) {
      await supabase.from("saved_mentors").delete().eq("mentee_id", user.id).eq("mentor_id", mentorId)
    } else {
      await supabase.from("saved_mentors").insert({ mentee_id: user.id, mentor_id: mentorId })
    }
  }, [user, savedIds])

  return { savedIds, toggleSave }
}
