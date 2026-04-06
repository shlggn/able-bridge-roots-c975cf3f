import * as React from "react"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/contexts/AuthContext"
import { useBookings } from "@/hooks/useBookings"
import { supabase } from "@/integrations/supabase/client"
import { getServiceType } from "@/lib/serviceTypes"
import { format, addDays, eachDayOfInterval, isBefore, isToday, startOfDay, addMonths } from "date-fns"
import { Check, ChevronLeft, ChevronRight, Calendar as CalendarIcon, Download, ExternalLink } from "lucide-react"
import type { ServiceData, PreBookingQuestion } from "@/hooks/useServices"

interface Props {
  open: boolean
  onClose: () => void
  service: ServiceData
  mentorId: string
  mentorName: string
  mentorAvatar?: string | null
}

type Step = "time" | "details" | "confirm" | "success"

interface TimeSlot {
  start: Date
  label: string
}

function generateICS(booking: { title: string; start: Date; duration: number; description: string; location: string; uid: string }) {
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
LOCATION:${booking.location}
END:VEVENT
END:VCALENDAR`
}

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2 mb-6" aria-label={`Step ${current} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < current ? "bg-primary" : "bg-border"}`} />
      ))}
    </div>
  )
}

export function BookingDrawer({ open, onClose, service, mentorId, mentorName, mentorAvatar }: Props) {
  const { user, profile } = useAuth()
  const { createBooking } = useBookings()
  const isAsync = service.delivery_format === "async"
  const totalSteps = isAsync ? 2 : 3

  const [step, setStep] = React.useState<Step>(isAsync ? "details" : "time")
  const [selectedDate, setSelectedDate] = React.useState<Date | null>(null)
  const [selectedSlot, setSelectedSlot] = React.useState<TimeSlot | null>(null)
  const [availableSlots, setAvailableSlots] = React.useState<TimeSlot[]>([])
  const [slotsLoading, setSlotsLoading] = React.useState(false)
  const [answers, setAnswers] = React.useState<Record<number, string>>({})
  const [accessNotes, setAccessNotes] = React.useState("")
  const [calendarMonth, setCalendarMonth] = React.useState(new Date())
  const [availability, setAvailability] = React.useState<Array<{ day_of_week: number; start_time: string; end_time: string }>>([])
  const [blockedDates, setBlockedDates] = React.useState<string[]>([])
  const [existingBookings, setExistingBookings] = React.useState<string[]>([])
  const [submitting, setSubmitting] = React.useState(false)
  const [createdBooking, setCreatedBooking] = React.useState<{ id: string; ics_uid: string } | null>(null)

  const questions = (service.pre_booking_questions || []) as PreBookingQuestion[]

  React.useEffect(() => {
    if (!open) return
    setStep(isAsync ? "details" : "time")
    setSelectedDate(null)
    setSelectedSlot(null)
    setAnswers({})
    setAccessNotes("")
    setCreatedBooking(null)

    // Fetch mentor availability
    async function load() {
      const [slotsRes, bookingsRes] = await Promise.all([
        supabase.from("availability_slots").select("*").eq("mentor_id", mentorId),
        supabase.from("bookings").select("scheduled_at, duration_minutes").eq("mentor_id", mentorId).in("status", ["confirmed", "pending"]),
      ])

      if (slotsRes.data) {
        const recurring = slotsRes.data.filter(s => s.is_recurring)
        const blocked = slotsRes.data.filter(s => s.blocked_date).map(s => s.blocked_date!)
        setAvailability(recurring.map(s => ({ day_of_week: s.day_of_week, start_time: s.start_time, end_time: s.end_time })))
        setBlockedDates(blocked)
      }
      if (bookingsRes.data) {
        setExistingBookings(bookingsRes.data.filter(b => b.scheduled_at).map(b => b.scheduled_at!))
      }
    }
    load()
  }, [open, mentorId, isAsync])

  const isDateAvailable = React.useCallback((date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd")
    if (blockedDates.includes(dateStr)) return false
    if (isBefore(date, startOfDay(new Date())) && !isToday(date)) return false
    const dayOfWeek = date.getDay()
    return availability.some(a => a.day_of_week === dayOfWeek)
  }, [availability, blockedDates])

  React.useEffect(() => {
    if (!selectedDate || isAsync) return
    setSlotsLoading(true)
    const dayOfWeek = selectedDate.getDay()
    const daySlots = availability.filter(a => a.day_of_week === dayOfWeek)
    const duration = service.duration_minutes || 30
    const slots: TimeSlot[] = []

    for (const window of daySlots) {
      const [startH, startM] = window.start_time.split(":").map(Number)
      const [endH, endM] = window.end_time.split(":").map(Number)
      const startMin = startH * 60 + startM
      const endMin = endH * 60 + endM

      for (let t = startMin; t + duration <= endMin; t += 30) {
        const slotDate = new Date(selectedDate)
        slotDate.setHours(Math.floor(t / 60), t % 60, 0, 0)
        if (isBefore(slotDate, new Date())) continue

        // Check if slot conflicts with existing bookings
        const slotISO = slotDate.toISOString()
        const hasConflict = existingBookings.some(b => {
          const bTime = new Date(b).getTime()
          const sTime = slotDate.getTime()
          return Math.abs(bTime - sTime) < duration * 60 * 1000
        })
        if (hasConflict) continue

        const h = Math.floor(t / 60)
        const m = t % 60
        const ampm = h >= 12 ? "PM" : "AM"
        const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
        slots.push({
          start: slotDate,
          label: `${h12}:${String(m).padStart(2, "0")} ${ampm} · ${duration} min`,
        })
      }
    }

    setAvailableSlots(slots)
    setSlotsLoading(false)
  }, [selectedDate, availability, existingBookings, service.duration_minutes, isAsync])

  const calendarDays = React.useMemo(() => {
    const start = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)
    const end = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0)
    return eachDayOfInterval({ start, end })
  }, [calendarMonth])

  const handleConfirm = async () => {
    if (!user) return
    setSubmitting(true)

    try {
      const answersArr = questions.map((q, i) => ({ question: q.question, answer: answers[i] || "" }))
      
      if (service.is_free) {
        // Free service: create booking directly
        const result = await createBooking({
          mentor_id: mentorId,
          service_id: service.id,
          scheduled_at: selectedSlot?.start.toISOString() || null,
          duration_minutes: service.duration_minutes,
          mentee_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          pre_booking_answers: answersArr,
          mentee_accessibility_notes: accessNotes || undefined,
          payment_status: "not_required",
        })

        if (result) {
          setCreatedBooking({ id: result.id, ics_uid: result.ics_uid || crypto.randomUUID() })
          setStep("success")
        }
      } else {
        // Paid service: create booking in pending state then process payment
        const result = await createBooking({
          mentor_id: mentorId,
          service_id: service.id,
          scheduled_at: selectedSlot?.start.toISOString() || null,
          duration_minutes: service.duration_minutes,
          mentee_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          pre_booking_answers: answersArr,
          mentee_accessibility_notes: accessNotes || undefined,
          payment_status: "pending",
        })

        if (result) {
          // Call checkout function
          const { data, error } = await supabase.functions.invoke("create-checkout-session", {
            body: {
              booking_id: result.id,
              service_id: service.id,
              mentor_id: mentorId,
              return_url: `${window.location.origin}/booking/success`,
            },
          })

          if (error) {
            throw new Error(error.message)
          }

          if (data?.auto_confirmed) {
            // For demo: skip Stripe and go to success
            setCreatedBooking({ id: result.id, ics_uid: result.ics_uid || crypto.randomUUID() })
            setStep("success")
          } else if (data?.checkout_url) {
            // In production: redirect to Stripe Checkout
            window.location.href = data.checkout_url
          }
        }
      }
    } catch (error) {
      console.error("Booking error:", error)
    } finally {
      setSubmitting(false)
    }
  }

  const downloadICS = () => {
    if (!createdBooking || !selectedSlot) return
    const ics = generateICS({
      title: `AbleBridge: ${service.title} with ${mentorName}`,
      start: selectedSlot.start,
      duration: service.duration_minutes || 30,
      description: service.description,
      location: "Online",
      uid: createdBooking.ics_uid,
    })
    const blob = new Blob([ics], { type: "text/calendar" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ablebridge-session.ics`
    a.click()
    URL.revokeObjectURL(url)
  }

  const googleCalUrl = selectedSlot ? (() => {
    const start = selectedSlot.start
    const end = new Date(start.getTime() + (service.duration_minutes || 30) * 60000)
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
    return `https://calendar.google.com/calendar/event?action=TEMPLATE&text=${encodeURIComponent(`AbleBridge: ${service.title}`)}&dates=${fmt(start)}/${fmt(end)}&details=${encodeURIComponent(service.description)}`
  })() : null

  const currentStepNum = step === "time" ? 1 : step === "details" ? (isAsync ? 1 : 2) : step === "confirm" ? (isAsync ? 2 : 3) : totalSteps

  const stIcon = getServiceType(service.type)

  return (
    <Sheet open={open} onOpenChange={o => { if (!o) onClose() }}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto p-6">
        {step !== "success" && <StepIndicator current={currentStepNum} total={totalSteps} />}

        {/* Step 1: Pick a Time */}
        {step === "time" && (
          <div>
            <h2 className="text-xl font-bold text-foreground mb-1">Pick a time</h2>
            <p className="text-sm text-muted-foreground mb-6">Choose a date and time for your session with {mentorName}.</p>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Calendar */}
              <div className="lg:col-span-3">
                <div className="flex items-center justify-between mb-3">
                  <button onClick={() => setCalendarMonth(addMonths(calendarMonth, -1))} className="p-2 hover:bg-muted rounded-lg min-h-[36px]" aria-label="Previous month">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold text-foreground">{format(calendarMonth, "MMMM yyyy")}</span>
                  <button onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))} className="p-2 hover:bg-muted rounded-lg min-h-[36px]" aria-label="Next month">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                    <div key={d} className="text-xs font-medium text-muted-foreground py-1">{d}</div>
                  ))}
                  {Array.from({ length: calendarDays[0]?.getDay() || 0 }).map((_, i) => <div key={`e${i}`} />)}
                  {calendarDays.map(day => {
                    const avail = isDateAvailable(day)
                    const selected = selectedDate && format(selectedDate, "yyyy-MM-dd") === format(day, "yyyy-MM-dd")
                    return (
                      <button
                        key={day.toISOString()}
                        onClick={() => avail && setSelectedDate(day)}
                        disabled={!avail}
                        className={`p-2 text-sm rounded-lg min-h-[40px] transition-colors ${
                          selected ? "bg-primary text-primary-foreground font-semibold" :
                          avail ? "text-foreground hover:bg-secondary" :
                          "text-muted-foreground/40 cursor-not-allowed"
                        } ${isToday(day) ? "underline" : ""}`}
                        aria-label={`${format(day, "EEEE, MMMM d")}, ${avail ? "available" : "unavailable"}`}
                        aria-disabled={!avail}
                      >
                        {day.getDate()}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Slots */}
              <div className="lg:col-span-2">
                {!selectedDate && availability.length === 0 ? (
                  <div className="text-center py-8">
                    <CalendarIcon className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm font-medium text-foreground mb-1">No availability set</p>
                    <p className="text-xs text-muted-foreground">This mentor hasn't set their schedule yet. Check back later or message them.</p>
                  </div>
                ) : !selectedDate ? (
                  <div className="text-center py-8">
                    <CalendarIcon className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Select a date to see available times</p>
                  </div>
                ) : slotsLoading ? (
                  <div className="space-y-2">{[1, 2, 3].map(i => <div key={i} className="h-10 bg-muted rounded-lg animate-pulse" />)}</div>
                ) : availableSlots.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No available slots on this date. Try another day.</p>
                ) : (
                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      Available times on {format(selectedDate, "MMM d")}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3">
                      Shown in your timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                    </p>
                    <div className="grid grid-cols-1 gap-2 max-h-[400px] overflow-y-auto">
                      {availableSlots.map((slot, i) => {
                        const isSelected = selectedSlot?.start.getTime() === slot.start.getTime()
                        return (
                          <button
                            key={i}
                            onClick={() => setSelectedSlot(slot)}
                            className={`text-sm px-3 py-2.5 rounded-lg border text-left transition-colors min-h-[44px] flex items-center gap-2 ${
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary"
                                : "border-border hover:border-primary/50 hover:bg-secondary"
                            }`}
                          >
                            {isSelected && <Check className="h-4 w-4 shrink-0" />}
                            {slot.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <Button variant="primary" disabled={!selectedSlot} onClick={() => setStep("details")}>
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Details */}
        {step === "details" && (
          <div>
            <h2 className="text-xl font-bold text-foreground mb-1">Session details</h2>
            <p className="text-sm text-muted-foreground mb-6">A few details before we confirm.</p>

            {/* Summary card */}
            <div className="rounded-xl border border-border bg-muted/30 p-4 mb-6 flex items-center gap-3">
              {mentorAvatar ? (
                <img src={mentorAvatar} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-sm font-bold text-primary">
                  {mentorName.charAt(0)}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-foreground">{mentorName}</p>
                <p className="text-xs text-muted-foreground">{service.title} · {service.is_free ? "Free" : `$${Number(service.price_usd).toFixed(0)}`}</p>
              </div>
            </div>

            {/* Pre-booking questions */}
            {questions.length > 0 && (
              <div className="space-y-4 mb-6">
                <h3 className="text-sm font-semibold text-foreground">Questions from {mentorName}</h3>
                {questions.map((q, i) => (
                  <div key={i}>
                    <Label className="text-sm">
                      {q.question} {q.required && <span className="text-destructive">*</span>}
                    </Label>
                    <Textarea
                      value={answers[i] || ""}
                      onChange={e => setAnswers(prev => ({ ...prev, [i]: e.target.value }))}
                      className="mt-1"
                      aria-required={q.required}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Accessibility notes */}
            {profile?.communication_prefs && profile.communication_prefs.length > 0 && (
              <div className="rounded-xl border border-border bg-secondary/30 p-4 mb-6">
                <p className="text-sm text-foreground font-medium mb-1">Your communication preferences will be shared with {mentorName}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {profile.communication_prefs.map(p => (
                    <Badge key={p} variant="secondary" className="text-xs">{p}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Additional notes */}
            <div className="mb-6">
              <Label className="text-sm">Additional accessibility notes (optional)</Label>
              <Textarea
                value={accessNotes}
                onChange={e => setAccessNotes(e.target.value)}
                placeholder="Anything else the mentor should know about your needs..."
                className="mt-1"
              />
            </div>

            {/* Cancellation policy */}
            <div className="rounded-xl border border-border bg-muted/30 p-4 mb-6">
              <p className="text-sm text-foreground">
                <span className="font-medium">Cancellation policy: </span>
                {service.cancellation_policy === "no_cancellations" && "No cancellations after booking."}
                {service.cancellation_policy === "up_to_24h" && "You can cancel for a full refund up to 24 hours before this session."}
                {service.cancellation_policy === "up_to_48h" && "You can cancel for a full refund up to 48 hours before this session."}
                {service.cancellation_policy === "anytime" && "You can cancel any time for a full refund."}
              </p>
            </div>

            <div className="flex justify-between">
              {!isAsync && (
                <Button variant="outline" onClick={() => setStep("time")}>
                  <ChevronLeft className="h-4 w-4 mr-1" /> Back
                </Button>
              )}
              <Button
                variant="primary"
                className="ml-auto"
                onClick={() => setStep("confirm")}
                disabled={questions.some((q, i) => q.required && !answers[i]?.trim())}
              >
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Confirm */}
        {step === "confirm" && (
          <div>
            <h2 className="text-xl font-bold text-foreground mb-1">Confirm your booking</h2>
            <p className="text-sm text-muted-foreground mb-6">Review and confirm.</p>

            <div className="rounded-xl border border-border bg-card p-5 space-y-4 mb-6">
              <div className="flex items-center gap-3">
                {mentorAvatar ? (
                  <img src={mentorAvatar} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-lg font-bold text-primary">
                    {mentorName.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-foreground">{mentorName}</p>
                  <p className="text-sm text-muted-foreground">{service.title}</p>
                </div>
              </div>
              <div className="border-t border-border pt-3 space-y-2 text-sm">
                {selectedSlot ? (
                  <>
                    <p><span className="text-muted-foreground">Date:</span> <span className="font-medium text-foreground">{format(selectedSlot.start, "EEEE, MMMM d, yyyy")}</span></p>
                    <p><span className="text-muted-foreground">Time:</span> <span className="font-medium text-foreground">{format(selectedSlot.start, "h:mm a")} ({Intl.DateTimeFormat().resolvedOptions().timeZone})</span></p>
                    <p><span className="text-muted-foreground">Duration:</span> <span className="font-medium text-foreground">{service.duration_minutes || 30} min</span></p>
                  </>
                ) : (
                  <p className="text-muted-foreground">Async — submit your materials after booking</p>
                )}
                <p>
                  <span className="text-muted-foreground">Price:</span>{" "}
                  <span className="font-medium text-foreground">
                    {service.is_free ? "Free · No payment required" : `$${Number(service.price_usd).toFixed(2)}`}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("details")}>
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
              <Button variant="primary" onClick={handleConfirm} disabled={submitting}>
                {submitting ? "Confirming…" : service.is_free ? "Confirm Booking" : `Pay $${Number(service.price_usd).toFixed(0)} & Confirm`}
              </Button>
            </div>
          </div>
        )}

        {/* Success */}
        {step === "success" && (
          <div className="text-center py-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10 mb-4">
              <Check className="h-8 w-8 text-success" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">You're booked with {mentorName}!</h2>

            <div className="rounded-xl border border-border bg-card p-4 mx-auto max-w-sm my-6 text-left text-sm space-y-1">
              <p className="font-semibold text-foreground">{service.title}</p>
              {selectedSlot && (
                <>
                  <p className="text-muted-foreground">{format(selectedSlot.start, "EEEE, MMMM d 'at' h:mm a")}</p>
                  <p className="text-muted-foreground">{service.duration_minutes || 30} min</p>
                </>
              )}
              {isAsync && <p className="text-muted-foreground">Submit your materials to get started</p>}
            </div>

            {selectedSlot && (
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

            <div className="flex flex-col gap-2 max-w-xs mx-auto">
              <Button variant="primary" onClick={onClose}>View my sessions</Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
