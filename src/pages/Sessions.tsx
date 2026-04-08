import * as React from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useBookings, type Booking } from "@/hooks/useBookings"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "sonner"
import { format, isPast, differenceInMinutes } from "date-fns"
import { Calendar, Video, FileText, Link2, MessageSquare, Star, NotebookPen } from "lucide-react"

const STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  confirmed: { label: "Confirmed", variant: "default" },
  pending: { label: "Pending", variant: "secondary" },
  cancelled: { label: "Cancelled", variant: "outline" },
  completed: { label: "Completed", variant: "secondary" },
  no_show: { label: "No-show", variant: "destructive" },
}

interface SessionCardProps {
  booking: Booking
  onCancel: (id: string) => void
  onMeetingLink: (id: string, currentLink: string) => void
  isMentor: boolean
  isUpcomingTab: boolean
}

function SessionCard({ booking, onCancel, onMeetingLink, isMentor, isUpcomingTab }: SessionCardProps) {
  const navigate = useNavigate()
  const name = isMentor
    ? booking.mentee_profile?.full_name || "Mentee"
    : booking.mentor_name || booking.mentor_profile?.username || "Mentor"
  const avatar = isMentor
    ? booking.mentee_profile?.avatar_url
    : booking.mentor_profile?.avatar_url
  const status = STATUS_BADGE[booking.status] || STATUS_BADGE.confirmed
  const isUpcoming = booking.scheduled_at && !isPast(new Date(booking.scheduled_at))
  const minutesToStart = booking.scheduled_at ? differenceInMinutes(new Date(booking.scheduled_at), new Date()) : null

  const handleMessage = () => {
    navigate("/messages", { state: { bookingId: booking.id, peerId: isMentor ? booking.mentee_id : booking.mentor_id } })
  }

  return (
    <article className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row gap-4">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        {avatar ? (
          <img src={avatar} alt="" className="h-12 w-12 rounded-full object-cover shrink-0" />
        ) : (
          <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-sm font-bold text-primary shrink-0">
            {name.charAt(0)}
          </div>
        )}
        <div className="min-w-0">
          <p className="font-semibold text-foreground truncate">{name}</p>
          <p className="text-sm text-muted-foreground truncate">{booking.service?.title || "Session"}</p>
          {booking.scheduled_at && (
            <p className="text-sm text-muted-foreground mt-1">
              {format(new Date(booking.scheduled_at), "MMM d, yyyy 'at' h:mm a")}
              {booking.duration_minutes && ` · ${booking.duration_minutes} min`}
            </p>
          )}
          {booking.video_room_url && (
            <a href={booking.video_room_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-1 inline-flex items-center gap-1">
              <Link2 className="h-3 w-3" /> Meeting link
            </a>
          )}
        </div>
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <Badge variant={status.variant}>{status.label}</Badge>

        {/* Action buttons row */}
        <div className="flex flex-wrap gap-2 justify-end">
          {booking.status !== "cancelled" && (
            <Button size="sm" variant="outline" onClick={handleMessage} className="gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" /> Message
            </Button>
          )}

          {/* Meeting link button — mentor only, upcoming confirmed */}
          {isMentor && booking.status === "confirmed" && isUpcomingTab && (
            <Button size="sm" variant="outline" onClick={() => onMeetingLink(booking.id, booking.video_room_url || "")} className="gap-1.5">
              <Link2 className="h-3.5 w-3.5" /> {booking.video_room_url ? "Edit Link" : "Add Link"}
            </Button>
          )}

          {/* Notes button — contextual label */}
          {booking.status !== "cancelled" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate(`/sessions/${booking.id}/notes`)}
              className="gap-1.5"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              {isUpcomingTab ? "Add Notes" : "View Notes"}
            </Button>
          )}

          {/* Join / Cancel */}
          {booking.status === "confirmed" && isUpcoming && minutesToStart !== null && (
            <>
              {minutesToStart <= 15 ? (
                <Button size="sm" className="bg-success hover:bg-success/90 gap-1.5">
                  <Video className="h-3.5 w-3.5" /> Join
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => onCancel(booking.id)}>Cancel</Button>
              )}
            </>
          )}

          {/* Review — mentee only, completed */}
          {!isMentor && booking.status === "completed" && (
            <Button size="sm" variant="outline" onClick={() => navigate(`/sessions/${booking.id}/review`)} className="gap-1">
              <Star className="h-3.5 w-3.5" /> Review
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

export default function Sessions() {
  const { profile } = useAuth()
  const isMentor = profile?.role === "mentor" || profile?.role === "both"
  const { bookings, loading, cancelBooking } = useBookings(isMentor ? "mentor" : "mentee")
  const [cancelId, setCancelId] = React.useState<string | null>(null)
  const [cancelReason, setCancelReason] = React.useState("changed_plans")
  const navigate = useNavigate()

  // Meeting link dialog state
  const [linkBookingId, setLinkBookingId] = React.useState<string | null>(null)
  const [meetingLink, setMeetingLink] = React.useState("")
  const [savingLink, setSavingLink] = React.useState(false)

  const upcoming = bookings.filter(b => b.status === "confirmed" && (b.scheduled_at ? !isPast(new Date(b.scheduled_at)) : true))
  const past = bookings.filter(b => b.status !== "confirmed" || (b.scheduled_at && isPast(new Date(b.scheduled_at))))

  const handleCancel = async () => {
    if (!cancelId) return
    await cancelBooking(cancelId, cancelReason)
    setCancelId(null)
  }

  const openMeetingLink = (id: string, currentLink: string) => {
    setLinkBookingId(id)
    setMeetingLink(currentLink)
  }

  const saveMeetingLink = async () => {
    if (!linkBookingId) return
    setSavingLink(true)
    const { error } = await supabase
      .from("bookings")
      .update({ video_room_url: meetingLink.trim() || null })
      .eq("id", linkBookingId)
    if (error) {
      toast.error("Failed to save meeting link")
    } else {
      toast.success("Meeting link saved")
      // Force reload bookings
      window.location.reload()
    }
    setSavingLink(false)
    setLinkBookingId(null)
  }

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">My Sessions</h1>

        <Tabs defaultValue="upcoming">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="mt-4 space-y-3">
            {loading ? (
              [1, 2, 3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)
            ) : upcoming.length === 0 ? (
              <EmptyState
                icon={Calendar}
                heading="No upcoming sessions"
                description={isMentor ? "When a mentee books with you, it will appear here." : "When you book a session with a mentor, it will appear here."}
                actionLabel={isMentor ? undefined : "Browse mentors"}
                onAction={isMentor ? undefined : () => navigate("/discover")}
              />
            ) : (
              upcoming.map(b => <SessionCard key={b.id} booking={b} onCancel={setCancelId} onMeetingLink={openMeetingLink} isMentor={isMentor} isUpcomingTab />)
            )}
          </TabsContent>

          <TabsContent value="past" className="mt-4 space-y-3">
            {loading ? (
              [1, 2].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)
            ) : past.length === 0 ? (
              <EmptyState icon={Calendar} heading="No past sessions" description="Your completed sessions will appear here." />
            ) : (
              past.map(b => <SessionCard key={b.id} booking={b} onCancel={setCancelId} onMeetingLink={openMeetingLink} isMentor={isMentor} isUpcomingTab={false} />)
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Cancel dialog */}
      <Dialog open={!!cancelId} onOpenChange={o => !o && setCancelId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this session?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground mb-4">Please select a reason for cancellation.</p>
          <Select value={cancelReason} onValueChange={setCancelReason}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="changed_plans">Changed plans</SelectItem>
              <SelectItem value="scheduling_conflict">Scheduling conflict</SelectItem>
              <SelectItem value="no_longer_needed">No longer needed</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setCancelId(null)}>Keep Session</Button>
            <Button variant="destructive" onClick={handleCancel}>Confirm Cancellation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Meeting link dialog */}
      <Dialog open={!!linkBookingId} onOpenChange={o => !o && setLinkBookingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Meeting Link</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground mb-2">Paste a Zoom, Google Meet, or other video call link for this session.</p>
          <Input
            value={meetingLink}
            onChange={e => setMeetingLink(e.target.value)}
            placeholder="https://zoom.us/j/..."
            type="url"
          />
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setLinkBookingId(null)}>Cancel</Button>
            <Button onClick={saveMeetingLink} disabled={savingLink}>
              {savingLink ? "Saving…" : "Save Link"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  )
}
