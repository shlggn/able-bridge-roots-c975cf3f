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
      .select(`
        *,
        service:services(title, type, delivery_format, duration_minutes, is_free, price_usd, cancellation_policy)
      `)
      .eq(col, user.id)
      .order("created_at", { ascending: false })

    if (data) {
      // Fetch mentor/mentee profiles separately
      const enriched: Booking[] = []
      for (const b of data) {
        const profileId = role === "mentee" ? b.mentor_id : b.mentee_id
        const profileTable = role === "mentee" ? "mentor_profiles" : "profiles"
        const profileCol = role === "mentee" ? "user_id" : "id"
        const { data: prof } = await supabase
          .from(profileTable as "profiles")
          .select(role === "mentee" ? "username, avatar_url, headline" : "full_name, avatar_url, communication_prefs")
          .eq(profileCol, profileId)
          .single()

        let mentorName: string | null = null
        if (role === "mentee") {
          const { data: mProf } = await supabase.from("profiles").select("full_name").eq("id", b.mentor_id).single()
          mentorName = mProf?.full_name || null
        }

        enriched.push({
          ...b,
          service: b.service as Booking["service"],
          ...(role === "mentee"
            ? { mentor_profile: prof as Booking["mentor_profile"], mentor_name: mentorName }
            : { mentee_profile: prof as Booking["mentee_profile"] }),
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
    const { data, error } = await supabase.from("bookings").insert({
      mentee_id: user.id,
      mentor_id: booking.mentor_id,
      service_id: booking.service_id,
      status: "confirmed",
      scheduled_at: booking.scheduled_at || null,
      duration_minutes: booking.duration_minutes || null,
      mentee_timezone: booking.mentee_timezone,
      pre_booking_answers: booking.pre_booking_answers || [],
      mentee_accessibility_notes: booking.mentee_accessibility_notes || null,
      payment_status: booking.payment_status || "not_required",
      ics_uid: crypto.randomUUID(),
    }).select().single()

    if (error) {
      toast.error("Failed to create booking")
      return null
    }
    toast.success("Booking confirmed!")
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
