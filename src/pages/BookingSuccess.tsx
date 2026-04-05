import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { supabase } from "@/integrations/supabase/client"
import { format } from "date-fns"
import { Check, Download, ExternalLink, Loader2 } from "lucide-react"

function generateICS(booking: { title: string; start: Date; duration: number; description: string; uid: string }) {
  const pad = (n: number) => String(n).padStart(2, "0")
  const toICS = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//AbleBridge//Booking//EN
BEGIN:VEVENT
UID:${booking.uid}
DTSTART:${toICS(booking.start)}
DURATION:PT${booking.duration}M
SUMMARY:${booking.title}
DESCRIPTION:${booking.description}
LOCATION:Online
END:VEVENT
END:VCALENDAR`
}

export default function BookingSuccess() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const bookingId = searchParams.get("booking_id")
  const [loading, setLoading] = React.useState(true)
  const [booking, setBooking] = React.useState<{
    id: string
    scheduled_at: string | null
    duration_minutes: number | null
    ics_uid: string | null
    mentor_name: string
    mentor_avatar: string | null
    service_title: string
    service_description: string
    is_async: boolean
  } | null>(null)

  React.useEffect(() => {
    async function load() {
      if (!bookingId) {
        navigate("/sessions")
        return
      }

      // If coming from Stripe checkout, confirm the booking
      const sessionId = searchParams.get("session_id")
      if (sessionId && !sessionId.startsWith("stub_")) {
        // Real Stripe payment completed - update booking status
        await supabase
          .from("bookings")
          .update({ status: "confirmed", payment_status: "held" })
          .eq("id", bookingId)
        
        // Update transaction status
        await supabase
          .from("transactions")
          .update({ status: "held" })
          .eq("stripe_checkout_session_id", sessionId)
      }

      const { data: b } = await supabase
        .from("bookings")
        .select("id, scheduled_at, duration_minutes, ics_uid, mentor_id, service_id")
        .eq("id", bookingId)
        .single()

      if (!b) {
        navigate("/sessions")
        return
      }

      // Fetch mentor and service
      const [mentorRes, serviceRes] = await Promise.all([
        supabase.from("mentor_profiles").select("username, avatar_url").eq("user_id", b.mentor_id).single(),
        supabase.from("services").select("title, description, delivery_format").eq("id", b.service_id).single(),
      ])

      const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", b.mentor_id).single()

      setBooking({
        id: b.id,
        scheduled_at: b.scheduled_at,
        duration_minutes: b.duration_minutes,
        ics_uid: b.ics_uid,
        mentor_name: profile?.full_name || mentorRes.data?.username || "Mentor",
        mentor_avatar: mentorRes.data?.avatar_url,
        service_title: serviceRes.data?.title || "Session",
        service_description: serviceRes.data?.description || "",
        is_async: serviceRes.data?.delivery_format === "async",
      })
      setLoading(false)
    }
    load()
  }, [bookingId, navigate])

  const downloadICS = () => {
    if (!booking || !booking.scheduled_at) return
    const ics = generateICS({
      title: `AbleBridge: ${booking.service_title} with ${booking.mentor_name}`,
      start: new Date(booking.scheduled_at),
      duration: booking.duration_minutes || 30,
      description: booking.service_description,
      uid: booking.ics_uid || crypto.randomUUID(),
    })
    const blob = new Blob([ics], { type: "text/calendar" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "ablebridge-session.ics"
    a.click()
    URL.revokeObjectURL(url)
  }

  const googleCalUrl = booking?.scheduled_at ? (() => {
    const start = new Date(booking.scheduled_at)
    const end = new Date(start.getTime() + (booking.duration_minutes || 30) * 60000)
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
    return `https://calendar.google.com/calendar/event?action=TEMPLATE&text=${encodeURIComponent(`AbleBridge: ${booking.service_title}`)}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent(booking.service_description)}`
  })() : null

  if (loading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </PageLayout>
    )
  }

  if (!booking) return null

  return (
    <PageLayout>
      <div className="max-w-md mx-auto text-center py-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10 mb-4">
          <Check className="h-8 w-8 text-success" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">You're booked with {booking.mentor_name}!</h1>
        <p className="text-muted-foreground mb-6">Your payment was successful and your session is confirmed.</p>

        <div className="rounded-xl border border-border bg-card p-5 text-left mb-6">
          <div className="flex items-center gap-3 mb-4">
            {booking.mentor_avatar ? (
              <img src={booking.mentor_avatar} alt="" className="h-12 w-12 rounded-full object-cover" />
            ) : (
              <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-lg font-bold text-primary">
                {booking.mentor_name.charAt(0)}
              </div>
            )}
            <div>
              <p className="font-semibold text-foreground">{booking.mentor_name}</p>
              <p className="text-sm text-muted-foreground">{booking.service_title}</p>
            </div>
          </div>
          <div className="border-t border-border pt-3 space-y-1 text-sm">
            {booking.scheduled_at ? (
              <>
                <p><span className="text-muted-foreground">Date:</span> <span className="font-medium text-foreground">{format(new Date(booking.scheduled_at), "EEEE, MMMM d, yyyy")}</span></p>
                <p><span className="text-muted-foreground">Time:</span> <span className="font-medium text-foreground">{format(new Date(booking.scheduled_at), "h:mm a")}</span></p>
                <p><span className="text-muted-foreground">Duration:</span> <span className="font-medium text-foreground">{booking.duration_minutes || 30} min</span></p>
              </>
            ) : (
              <p className="text-muted-foreground">Async — submit your materials to get started</p>
            )}
          </div>
        </div>

        {booking.scheduled_at && (
          <div className="flex flex-wrap gap-2 justify-center mb-6">
            {googleCalUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={googleCalUrl} target="_blank" rel="noopener noreferrer" aria-label="Add to Google Calendar (opens in new tab)">
                  <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Google Calendar
                </a>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={downloadICS}>
              <Download className="h-3.5 w-3.5 mr-1.5" /> Download .ics
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Button variant="primary" onClick={() => navigate("/sessions")}>View my sessions</Button>
        </div>
      </div>
    </PageLayout>
  )
}
