import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface Review {
  id: string
  booking_id: string
  mentee_id: string
  mentor_id: string
  rating: number
  review_text: string | null
  quick_tags: string[] | null
  mentor_reply: string | null
  mentor_reply_at: string | null
  is_flagged: boolean
  is_visible: boolean
  created_at: string
  mentee_initial?: string
}

export function useReviews(mentorId: string | null) {
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [loading, setLoading] = React.useState(true)
  const [stats, setStats] = React.useState({ average: 0, count: 0 })

  const fetchReviews = React.useCallback(async () => {
    if (!mentorId) return
    setLoading(true)
    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("mentor_id", mentorId)
      .eq("is_visible", true)
      .order("created_at", { ascending: false })

    if (data) {
      // Enrich with mentee initials
      const enriched: Review[] = []
      for (const r of data) {
        const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", r.mentee_id).single()
        const name = prof?.full_name || "Mentee"
        const initial = name.split(" ").map((w: string) => w[0]).join("").charAt(0).toUpperCase()
        enriched.push({ ...r, quick_tags: r.quick_tags as string[] | null, mentee_initial: initial } as Review)
      }
      setReviews(enriched)

      const avg = enriched.length > 0 ? enriched.reduce((s, r) => s + r.rating, 0) / enriched.length : 0
      setStats({ average: avg, count: enriched.length })
    }
    setLoading(false)
  }, [mentorId])

  React.useEffect(() => { fetchReviews() }, [fetchReviews])

  return { reviews, loading, stats, refetch: fetchReviews }
}

export function useSubmitReview() {
  const { user } = useAuth()
  const [submitting, setSubmitting] = React.useState(false)

  const submitReview = React.useCallback(async (params: {
    booking_id: string
    mentor_id: string
    rating: number
    review_text?: string
    quick_tags?: string[]
  }) => {
    if (!user) return false
    setSubmitting(true)
    const { error } = await supabase.from("reviews").insert({
      booking_id: params.booking_id,
      mentee_id: user.id,
      mentor_id: params.mentor_id,
      rating: params.rating,
      review_text: params.review_text || null,
      quick_tags: params.quick_tags || null,
    })
    setSubmitting(false)
    if (error) {
      toast.error(error.message.includes("duplicate") ? "You've already reviewed this session" : "Failed to submit review")
      return false
    }
    toast.success("Review submitted!")
    return true
  }, [user])

  const submitMentorReply = React.useCallback(async (reviewId: string, reply: string) => {
    const { error } = await supabase.from("reviews").update({
      mentor_reply: reply,
      mentor_reply_at: new Date().toISOString(),
    }).eq("id", reviewId)
    if (error) { toast.error("Failed to save reply"); return false }
    toast.success("Reply saved")
    return true
  }, [])

  return { submitReview, submitMentorReply, submitting }
}
