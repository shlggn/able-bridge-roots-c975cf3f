import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAvailability, type DaySchedule } from "@/hooks/useAvailability"
import { Plus, X, Calendar as CalendarIcon } from "lucide-react"
import { format, addMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isToday, isBefore } from "date-fns"

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

function timeOptions(startAfter?: string) {
  const opts: string[] = []
  for (let h = 6; h <= 23; h++) {
    for (let m = 0; m < 60; m += 30) {
      const t = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
      if (!startAfter || t > startAfter) opts.push(t)
    }
  }
  if (!startAfter) opts.push("00:00")
  return opts
}

function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number)
  const ampm = h >= 12 ? "PM" : "AM"
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`
}

function DayRow({ day, schedule: daySchedule, onChange }: {
  day: number; schedule: DaySchedule; onChange: (s: DaySchedule) => void
}) {
  const toggleEnabled = () => {
    onChange({
      ...daySchedule,
      enabled: !daySchedule.enabled,
      windows: !daySchedule.enabled && daySchedule.windows.length === 0
        ? [{ start: "09:00", end: "17:00" }]
        : daySchedule.windows,
    })
  }

  const updateWindow = (idx: number, field: "start" | "end", value: string) => {
    const windows = [...daySchedule.windows]
    windows[idx] = { ...windows[idx], [field]: value }
    onChange({ ...daySchedule, windows })
  }

  const addWindow = () => {
    if (daySchedule.windows.length >= 3) return
    onChange({ ...daySchedule, windows: [...daySchedule.windows, { start: "13:00", end: "17:00" }] })
  }

  const removeWindow = (idx: number) => {
    const windows = daySchedule.windows.filter((_, i) => i !== idx)
    onChange({ ...daySchedule, windows, enabled: windows.length > 0 })
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-3 py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-3 min-w-[140px]">
        <Switch checked={daySchedule.enabled} onCheckedChange={toggleEnabled} aria-label={`Enable ${DAY_NAMES[day]}`} />
        <span className="font-medium text-foreground text-sm">{DAY_NAMES[day]}</span>
      </div>
      {daySchedule.enabled && (
        <div className="flex-1 space-y-2">
          {daySchedule.windows.map((w, idx) => (
            <div key={idx} className="flex items-center gap-2 flex-wrap">
              <Select value={w.start} onValueChange={v => updateWindow(idx, "start", v)}>
                <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
                <SelectContent>{timeOptions().map(t => <SelectItem key={t} value={t}>{formatTime(t)}</SelectItem>)}</SelectContent>
              </Select>
              <span className="text-muted-foreground text-sm">to</span>
              <Select value={w.end} onValueChange={v => updateWindow(idx, "end", v)}>
                <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
                <SelectContent>{timeOptions(w.start).map(t => <SelectItem key={t} value={t}>{formatTime(t)}</SelectItem>)}</SelectContent>
              </Select>
              {daySchedule.windows.length > 1 && (
                <button onClick={() => removeWindow(idx)} className="p-1 text-muted-foreground hover:text-destructive min-h-[28px]" aria-label="Remove window">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
          {daySchedule.windows.length < 3 && (
            <button onClick={addWindow} className="text-xs text-primary hover:underline min-h-[28px] inline-flex items-center gap-1">
              <Plus className="h-3 w-3" /> Add another window
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function BlockedDatesTab({ blockedDates, toggleDate, clearAll }: {
  blockedDates: string[]; toggleDate: (d: string) => void; clearAll: () => void
}) {
  const [baseMonth, setBaseMonth] = React.useState(new Date())
  const months = [baseMonth, addMonths(baseMonth, 1), addMonths(baseMonth, 2)]

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Click a date to block it. Blocked dates won't show available slots to mentees.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {months.map((month, mi) => {
          const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) })
          const startDay = days[0].getDay()
          return (
            <div key={mi}>
              <div className="flex items-center justify-between mb-2">
                {mi === 0 && (
                  <button onClick={() => setBaseMonth(addMonths(baseMonth, -1))} className="text-muted-foreground hover:text-foreground p-1 min-h-[28px]" aria-label="Previous month">←</button>
                )}
                <h3 className="text-sm font-semibold text-foreground text-center flex-1">{format(month, "MMMM yyyy")}</h3>
                {mi === 2 && (
                  <button onClick={() => setBaseMonth(addMonths(baseMonth, 1))} className="text-muted-foreground hover:text-foreground p-1 min-h-[28px]" aria-label="Next month">→</button>
                )}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                  <div key={d} className="text-xs text-muted-foreground font-medium p-1">{d}</div>
                ))}
                {Array.from({ length: startDay }).map((_, i) => <div key={`e${i}`} />)}
                {days.map(day => {
                  const dateStr = format(day, "yyyy-MM-dd")
                  const isBlocked = blockedDates.includes(dateStr)
                  const isPast = isBefore(day, new Date()) && !isToday(day)
                  return (
                    <button
                      key={dateStr}
                      onClick={() => !isPast && toggleDate(dateStr)}
                      disabled={isPast}
                      className={`text-xs p-1.5 rounded min-h-[32px] transition-colors ${
                        isBlocked ? "bg-destructive text-destructive-foreground" :
                        isToday(day) ? "bg-primary/10 text-primary font-bold" :
                        isPast ? "text-muted-foreground/40 cursor-not-allowed" :
                        "text-foreground hover:bg-muted"
                      }`}
                      aria-label={`${format(day, "EEEE, MMMM d")}${isBlocked ? ", blocked" : ""}`}
                    >
                      {day.getDate()}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      {blockedDates.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">Blocked dates ({blockedDates.length})</h3>
            <button onClick={clearAll} className="text-xs text-destructive hover:underline min-h-[28px]">Clear all</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {blockedDates.sort().map(d => (
              <span key={d} className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full bg-destructive/10 text-destructive">
                {format(new Date(d + "T12:00:00"), "MMM d, yyyy")}
                <button onClick={() => toggleDate(d)} className="hover:text-destructive-foreground" aria-label={`Unblock ${d}`}>
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function MentorAvailability() {
  const {
    schedule, setSchedule,
    blockedDates, toggleBlockedDate, clearBlockedDates,
    bufferMinutes, setBufferMinutes,
    advanceNotice, setAdvanceNotice,
    loading, saving, saveSchedule,
  } = useAvailability()

  const updateDay = (day: number, daySchedule: DaySchedule) => {
    setSchedule(prev => ({ ...prev, [day]: daySchedule }))
  }

  if (loading) {
    return (
      <PageLayout>
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map(i => <div key={i} className="h-16 bg-muted rounded-xl" />)}
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Availability</h1>
            <p className="text-sm text-muted-foreground mt-1">Set when mentees can book sessions with you.</p>
          </div>
        </div>

        <Tabs defaultValue="schedule" className="space-y-6">
          <TabsList>
            <TabsTrigger value="schedule">Weekly Schedule</TabsTrigger>
            <TabsTrigger value="blocked">Blocked Dates</TabsTrigger>
          </TabsList>

          <TabsContent value="schedule" className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-5">
              {[1, 2, 3, 4, 5, 6, 0].map(day => (
                <DayRow key={day} day={day} schedule={schedule[day]} onChange={s => updateDay(day, s)} />
              ))}
            </div>

            <div className="rounded-xl border border-border bg-card p-5 space-y-4">
              <h2 className="text-sm font-semibold text-foreground">Session settings</h2>
              <p className="text-xs text-muted-foreground">
                All times are in your local timezone. Mentees see times in their own timezone.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Buffer between sessions</label>
                  <Select value={String(bufferMinutes)} onValueChange={v => setBufferMinutes(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[0, 15, 30, 45, 60].map(m => <SelectItem key={m} value={String(m)}>{m === 0 ? "No buffer" : `${m} min`}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground block mb-1.5">Advance booking notice</label>
                  <Select value={advanceNotice} onValueChange={setAdvanceNotice}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="same_day">Same day</SelectItem>
                      <SelectItem value="24_hours">24 hours</SelectItem>
                      <SelectItem value="48_hours">48 hours</SelectItem>
                      <SelectItem value="1_week">1 week</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">Mentees can't book closer than this to the start time.</p>
                </div>
              </div>
            </div>

            <Button variant="primary" onClick={saveSchedule} disabled={saving} className="w-full sm:w-auto">
              {saving ? "Saving…" : "Save Availability"}
            </Button>
          </TabsContent>

          <TabsContent value="blocked">
            <div className="rounded-xl border border-border bg-card p-5">
              <BlockedDatesTab blockedDates={blockedDates} toggleDate={toggleBlockedDate} clearAll={clearBlockedDates} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  )
}
