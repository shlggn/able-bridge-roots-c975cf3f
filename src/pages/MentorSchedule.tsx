import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { useBookings, type Booking } from "@/hooks/useBookings"
import { format, startOfWeek, endOfWeek, addWeeks, eachDayOfInterval, isSameDay, isToday } from "date-fns"
import { ChevronLeft, ChevronRight, Calendar, Video } from "lucide-react"

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8) // 8am–8pm

export default function MentorSchedule() {
  const { bookings, loading, completeBooking } = useBookings("mentor")
  const [currentWeekStart, setCurrentWeekStart] = React.useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [selectedBooking, setSelectedBooking] = React.useState<Booking | null>(null)

  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 })
  const weekDays = eachDayOfInterval({ start: currentWeekStart, end: weekEnd })

  const weekBookings = bookings.filter(b =>
    b.scheduled_at && b.status === "confirmed" &&
    new Date(b.scheduled_at) >= currentWeekStart &&
    new Date(b.scheduled_at) <= weekEnd
  )

  const confirmedCount = weekBookings.length
  const asyncPending = bookings.filter(b => b.status === "confirmed" && b.service?.delivery_format === "async" && b.async_submission_url && !b.async_feedback_url).length

  return (
    <PageLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">Schedule</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCurrentWeekStart(addWeeks(currentWeekStart, -1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCurrentWeekStart(addWeeks(currentWeekStart, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          {format(currentWeekStart, "MMM d")} – {format(weekEnd, "MMM d, yyyy")}
        </p>

        {/* Week at a glance */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Confirmed sessions</p>
            <p className="text-2xl font-bold text-foreground">{confirmedCount}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Pending async reviews</p>
            <p className="text-2xl font-bold text-foreground">{asyncPending}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">This week</p>
            <p className="text-2xl font-bold text-foreground">{weekBookings.length} sessions</p>
          </div>
        </div>

        {/* Week grid */}
        {loading ? (
          <div className="h-96 bg-muted rounded-xl animate-pulse" />
        ) : weekBookings.length === 0 ? (
          <EmptyState icon={Calendar} heading="No sessions this week" description="Your confirmed sessions will appear here on the calendar." />
        ) : (
          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <div className="grid grid-cols-8 min-w-[700px]">
              {/* Header */}
              <div className="border-b border-border p-2" />
              {weekDays.map(day => (
                <div key={day.toISOString()} className={`border-b border-l border-border p-2 text-center ${isToday(day) ? "bg-primary/5" : ""}`}>
                  <p className="text-xs text-muted-foreground">{format(day, "EEE")}</p>
                  <p className={`text-sm font-semibold ${isToday(day) ? "text-primary" : "text-foreground"}`}>{format(day, "d")}</p>
                </div>
              ))}

              {/* Hour rows */}
              {HOURS.map(hour => (
                <React.Fragment key={hour}>
                  <div className="border-b border-border p-2 text-xs text-muted-foreground text-right pr-3">
                    {hour > 12 ? hour - 12 : hour}{hour >= 12 ? "pm" : "am"}
                  </div>
                  {weekDays.map(day => {
                    const dayBookings = weekBookings.filter(b => {
                      const bDate = new Date(b.scheduled_at!)
                      return isSameDay(bDate, day) && bDate.getHours() === hour
                    })
                    return (
                      <div key={day.toISOString()} className={`border-b border-l border-border p-1 min-h-[48px] ${isToday(day) ? "bg-primary/5" : ""}`}>
                        {dayBookings.map(b => (
                          <button
                            key={b.id}
                            onClick={() => setSelectedBooking(b)}
                            className="w-full text-left text-xs bg-primary/10 text-primary rounded px-1.5 py-1 truncate hover:bg-primary/20 transition-colors min-h-[28px]"
                          >
                            {b.mentee_profile?.full_name || "Mentee"} · {b.service?.title}
                          </button>
                        ))}
                      </div>
                    )
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Session detail drawer */}
      <Sheet open={!!selectedBooking} onOpenChange={o => !o && setSelectedBooking(null)}>
        <SheetContent className="overflow-y-auto">
          {selectedBooking && (
            <div className="space-y-4 pt-4">
              <h2 className="text-lg font-bold text-foreground">Session Details</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">Mentee</p>
                  <p className="text-sm font-semibold text-foreground">{selectedBooking.mentee_profile?.full_name || "Mentee"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Service</p>
                  <p className="text-sm text-foreground">{selectedBooking.service?.title}</p>
                </div>
                {selectedBooking.scheduled_at && (
                  <div>
                    <p className="text-xs text-muted-foreground">Date & Time</p>
                    <p className="text-sm text-foreground">{format(new Date(selectedBooking.scheduled_at), "EEEE, MMMM d 'at' h:mm a")}</p>
                  </div>
                )}
                {selectedBooking.mentee_accessibility_notes && (
                  <div>
                    <p className="text-xs text-muted-foreground">Accessibility notes</p>
                    <p className="text-sm text-foreground">{selectedBooking.mentee_accessibility_notes}</p>
                  </div>
                )}
                {selectedBooking.mentee_profile?.communication_prefs && selectedBooking.mentee_profile.communication_prefs.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground">Communication preferences</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedBooking.mentee_profile.communication_prefs.map(p => (
                        <Badge key={p} variant="secondary" className="text-xs">{p}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {Array.isArray(selectedBooking.pre_booking_answers) && (selectedBooking.pre_booking_answers as Array<{question: string; answer: string}>).length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Pre-booking answers</p>
                    {(selectedBooking.pre_booking_answers as Array<{question: string; answer: string}>).map((qa, i) => (
                      <div key={i} className="mb-2">
                        <p className="text-xs font-medium text-foreground">{qa.question}</p>
                        <p className="text-sm text-muted-foreground">{qa.answer || "—"}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 pt-4 border-t border-border">
                <Button variant="primary" size="sm">
                  <Video className="h-4 w-4 mr-1.5" /> Join Session
                </Button>
                <Button variant="outline" size="sm" onClick={() => { completeBooking(selectedBooking.id); setSelectedBooking(null) }}>
                  Mark Completed
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </PageLayout>
  )
}
