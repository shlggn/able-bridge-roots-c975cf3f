import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface AvailabilitySlot {
  id: string
  mentor_id: string
  day_of_week: number
  start_time: string
  end_time: string
  buffer_minutes: number
  is_recurring: boolean
  blocked_date: string | null
}

export interface DaySchedule {
  enabled: boolean
  windows: { start: string; end: string }[]
}

export type WeekSchedule = Record<number, DaySchedule>

const DEFAULT_SCHEDULE: WeekSchedule = Object.fromEntries(
  [0, 1, 2, 3, 4, 5, 6].map(d => [d, { enabled: false, windows: [] }])
)

export function useAvailability() {
  const { user } = useAuth()
  const [schedule, setSchedule] = React.useState<WeekSchedule>(DEFAULT_SCHEDULE)
  const [blockedDates, setBlockedDates] = React.useState<string[]>([])
  const [bufferMinutes, setBufferMinutes] = React.useState(15)
  const [advanceNotice, setAdvanceNotice] = React.useState("24_hours")
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)

  const fetchAvailability = React.useCallback(async () => {
    if (!user) return
    setLoading(true)

    const [slotsRes, profileRes] = await Promise.all([
      supabase.from("availability_slots").select("*").eq("mentor_id", user.id),
      supabase.from("mentor_profiles").select("buffer_minutes, advance_notice").eq("user_id", user.id).single(),
    ])

    if (profileRes.data) {
      setBufferMinutes(profileRes.data.buffer_minutes ?? 15)
      setAdvanceNotice(profileRes.data.advance_notice ?? "24_hours")
    }

    if (slotsRes.data) {
      const newSchedule: WeekSchedule = { ...DEFAULT_SCHEDULE }
      Object.keys(newSchedule).forEach(k => {
        newSchedule[Number(k)] = { enabled: false, windows: [] }
      })
      const blocked: string[] = []

      for (const slot of slotsRes.data) {
        if (slot.blocked_date) {
          blocked.push(slot.blocked_date)
        } else if (slot.is_recurring) {
          const day = slot.day_of_week
          if (!newSchedule[day]) newSchedule[day] = { enabled: false, windows: [] }
          newSchedule[day].enabled = true
          newSchedule[day].windows.push({ start: slot.start_time, end: slot.end_time })
        }
      }

      setSchedule(newSchedule)
      setBlockedDates(blocked)
    }
    setLoading(false)
  }, [user])

  React.useEffect(() => { fetchAvailability() }, [fetchAvailability])

  const saveSchedule = React.useCallback(async () => {
    if (!user) return
    setSaving(true)

    // Delete existing recurring slots
    await supabase.from("availability_slots")
      .delete()
      .eq("mentor_id", user.id)
      .eq("is_recurring", true)

    // Insert new recurring slots
    const inserts: Array<{
      mentor_id: string; day_of_week: number; start_time: string;
      end_time: string; buffer_minutes: number; is_recurring: boolean
    }> = []

    for (const [dayStr, day] of Object.entries(schedule)) {
      if (!day.enabled) continue
      for (const w of day.windows) {
        inserts.push({
          mentor_id: user.id,
          day_of_week: Number(dayStr),
          start_time: w.start,
          end_time: w.end,
          buffer_minutes: bufferMinutes,
          is_recurring: true,
        })
      }
    }

    if (inserts.length > 0) {
      await supabase.from("availability_slots").insert(inserts)
    }

    // Update mentor profile settings
    await supabase.from("mentor_profiles")
      .update({ buffer_minutes: bufferMinutes, advance_notice: advanceNotice })
      .eq("user_id", user.id)

    toast.success("Availability updated!")
    setSaving(false)
  }, [user, schedule, bufferMinutes, advanceNotice])

  const toggleBlockedDate = React.useCallback(async (dateStr: string) => {
    if (!user) return
    const isBlocked = blockedDates.includes(dateStr)

    if (isBlocked) {
      await supabase.from("availability_slots")
        .delete()
        .eq("mentor_id", user.id)
        .eq("blocked_date", dateStr)
      setBlockedDates(prev => prev.filter(d => d !== dateStr))
    } else {
      await supabase.from("availability_slots").insert({
        mentor_id: user.id,
        day_of_week: 0,
        start_time: "00:00",
        end_time: "00:00",
        buffer_minutes: 0,
        is_recurring: false,
        blocked_date: dateStr,
      })
      setBlockedDates(prev => [...prev, dateStr])
    }
  }, [user, blockedDates])

  const clearBlockedDates = React.useCallback(async () => {
    if (!user) return
    await supabase.from("availability_slots")
      .delete()
      .eq("mentor_id", user.id)
      .eq("is_recurring", false)
    setBlockedDates([])
    toast.success("Blocked dates cleared")
  }, [user])

  return {
    schedule, setSchedule,
    blockedDates, toggleBlockedDate, clearBlockedDates,
    bufferMinutes, setBufferMinutes,
    advanceNotice, setAdvanceNotice,
    loading, saving, saveSchedule, refetch: fetchAvailability,
  }
}
