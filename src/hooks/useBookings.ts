import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface Booking {
  id: string
  mentee_id: string
  mentor_id: string
  service_id: string
  status: string
  scheduled_at: string | null
  duration_minutes: number | null
  mentee_timezone: string | null
  pre_booking_answers: unknown
  mentee_accessibility_notes: string | null
  cancellation_reason: string | null
  cancelled_by: string | null
  cancelled_at: string | null
  completed_at: string | null
  video_room_url: string | null
  async_submission_url: string | null
  async_submission_at: string | null
  async_feedback_url: string | null
  async_feedback_at: string | null
  async_feedback_due_at: string | null
  payment_status: string
  ics_uid: string | null
  created_at: string
  // Joined data
  service?: { title: string; type: string; delivery_format: string; duration_minutes: number | null; is_free: boolean; price_usd: number | null; cancellation_policy: string }
  mentor_profile?: { username: string; avatar_url: string | null; headline: string | null }
  mentor_name?: string | null
  mentee_profile?: { full_name: string | null; avatar_url: string | null; communication_prefs: string[] | null }
}

export function useBookings(role: "mentee" | "mentor" = "mentee") {
  const { user } = useAuth()
  const [bookings, setBookings] = React.useState<Booking[]>([])
  const [loading, setLoading] = React.useState(true)

  const fetchBookings = React.useCallback(async () => {
    if (!user) return
    setLoading(true)

    const col = role === "mentee" ? "mentee_id" : "mentor_id"
    const { data } = await supabase
      .from("bookings")
      .select(`*`)
      .eq(col, user.id)
      .order("created_at", { ascending: false })

    if (data) {
      const enriched: Booking[] = []
      for (const b of data as Array<Record<string, unknown>>) {
        // Fetch service
        const { data: svc } = await supabase.from("services").select("title, type, delivery_format, duration_minutes, is_free, price_usd, cancellation_policy").eq("id", b.service_id as string).single()

        // Fetch profiles
        let mentorProfile = undefined
        let mentorName: string | null = null
        let menteeProfile = undefined

        if (role === "mentee") {
          const { data: mp } = await supabase.from("mentor_profiles").select("username, avatar_url, headline").eq("user_id", b.mentor_id as string).single()
          mentorProfile = mp as Booking["mentor_profile"]
          const { data: mProf } = await supabase.from("profiles").select("full_name").eq("id", b.mentor_id as string).single()
          mentorName = mProf?.full_name || null
        } else {
          const { data: mp } = await supabase.from("profiles").select("full_name, avatar_url, communication_prefs").eq("id", b.mentee_id as string).single()
          menteeProfile = mp as Booking["mentee_profile"]
        }

        enriched.push({
          ...(b as unknown as Booking),
          service: svc as Booking["service"],
          mentor_profile: mentorProfile,
          mentor_name: mentorName,
          mentee_profile: menteeProfile,
        })
      }
      setBookings(enriched)
    }
    setLoading(false)
  }, [user, role])

  React.useEffect(() => { fetchBookings() }, [fetchBookings])

  const createBooking = React.useCallback(async (booking: {
    mentor_id: string; service_id: string; scheduled_at?: string | null;
    duration_minutes?: number | null; mentee_timezone: string;
    pre_booking_answers?: unknown; mentee_accessibility_notes?: string;
    payment_status?: string
  }) => {
    if (!user) return null
    const icsUid = crypto.randomUUID()
    
    // Determine initial status based on payment
    const initialStatus = booking.payment_status === "not_required" ? "confirmed" : "pending"
    
    const { data, error } = await supabase.from("bookings").insert([{
      mentee_id: user.id,
      mentor_id: booking.mentor_id,
      service_id: booking.service_id,
      status: initialStatus,
      scheduled_at: booking.scheduled_at || null,
      duration_minutes: booking.duration_minutes || null,
      mentee_timezone: booking.mentee_timezone,
      pre_booking_answers: (booking.pre_booking_answers || []) as import("@/integrations/supabase/types").Json,
      mentee_accessibility_notes: booking.mentee_accessibility_notes || null,
      payment_status: booking.payment_status || "not_required",
      ics_uid: icsUid,
    }]).select().single()

    if (error) {
      toast.error("Failed to create booking")
      return null
    }
    
    if (initialStatus === "confirmed") {
      toast.success("Booking confirmed!")
    }
    
    await fetchBookings()
    return data
  }, [user, fetchBookings])

  const cancelBooking = React.useCallback(async (bookingId: string, reason: string) => {
    if (!user) return
    const { error } = await supabase.from("bookings").update({
      status: "cancelled",
      cancellation_reason: reason,
      cancelled_by: user.id,
      cancelled_at: new Date().toISOString(),
    }).eq("id", bookingId)

    if (error) {
      toast.error("Failed to cancel booking")
      return
    }
    toast.success("Booking cancelled")
    await fetchBookings()
  }, [user, fetchBookings])

  const completeBooking = React.useCallback(async (bookingId: string) => {
    if (!user) return
    await supabase.from("bookings").update({
      status: "completed",
      completed_at: new Date().toISOString(),
    }).eq("id", bookingId)
    await fetchBookings()
  }, [user, fetchBookings])

  return { bookings, loading, createBooking, cancelBooking, completeBooking, refetch: fetchBookings }
}
