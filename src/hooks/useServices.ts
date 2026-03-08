import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface PreBookingQuestion {
  question: string
  required: boolean
}

export interface ServiceData {
  id: string
  mentor_id: string
  type: string
  title: string
  description: string
  delivery_format: string
  duration_minutes: number | null
  async_turnaround_days: number | null
  video_setup: string | null
  custom_video_link: string | null
  is_free: boolean
  price_usd: number | null
  max_weekly_bookings: number | null
  pre_booking_questions: PreBookingQuestion[]
  cancellation_policy: string
  is_active: boolean
  is_draft: boolean
  booking_count: number
  created_at: string
  updated_at: string
}

export function useServices() {
  const { user } = useAuth()
  const [services, setServices] = React.useState<ServiceData[]>([])
  const [loading, setLoading] = React.useState(true)

  const fetchServices = React.useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data } = await supabase
      .from("services")
      .select("*")
      .eq("mentor_id", user.id)
      .order("created_at", { ascending: false })
    if (data) {
      setServices(data.map(s => ({
        ...s,
        pre_booking_questions: Array.isArray(s.pre_booking_questions)
          ? s.pre_booking_questions as unknown as PreBookingQuestion[]
          : [],
      })) as ServiceData[])
    }
    setLoading(false)
  }, [user])

  React.useEffect(() => { fetchServices() }, [fetchServices])

  const createService = React.useCallback(async (service: Omit<ServiceData, "id" | "mentor_id" | "booking_count" | "created_at" | "updated_at">) => {
    if (!user) return null
    const payload = {
      mentor_id: user.id,
      type: service.type,
      title: service.title,
      description: service.description,
      delivery_format: service.delivery_format,
      duration_minutes: service.duration_minutes,
      async_turnaround_days: service.async_turnaround_days,
      video_setup: service.video_setup,
      custom_video_link: service.custom_video_link,
      is_free: service.is_free,
      price_usd: service.price_usd,
      max_weekly_bookings: service.max_weekly_bookings,
      pre_booking_questions: JSON.parse(JSON.stringify(service.pre_booking_questions)),
      cancellation_policy: service.cancellation_policy,
      is_active: service.is_active,
      is_draft: service.is_draft,
    }
    const { data, error } = await supabase.from("services").insert(payload).select().single()
    if (error) {
      toast.error("Failed to create service")
      return null
    }
    toast.success("Service created!")
    await fetchServices()
    return data
  }, [user, fetchServices])

  const updateService = React.useCallback(async (id: string, patch: Partial<ServiceData>) => {
    if (!user) return
    const updatePayload: Record<string, unknown> = { ...patch }
    delete updatePayload.id
    delete updatePayload.mentor_id
    delete updatePayload.created_at
    delete updatePayload.updated_at
    const { error } = await supabase.from("services").update(updatePayload).eq("id", id).eq("mentor_id", user.id)
    if (error) {
      toast.error("Failed to update service")
      return
    }
    toast.success("Service updated!")
    await fetchServices()
  }, [user, fetchServices])

  const deleteService = React.useCallback(async (id: string) => {
    if (!user) return
    const { error } = await supabase.from("services").delete().eq("id", id).eq("mentor_id", user.id)
    if (error) {
      toast.error("Failed to delete service")
      return
    }
    toast.success("Service deleted")
    await fetchServices()
  }, [user, fetchServices])

  const toggleActive = React.useCallback(async (id: string, active: boolean) => {
    if (!user) return
    const { error } = await supabase.from("services").update({ is_active: active }).eq("id", id).eq("mentor_id", user.id)
    if (error) {
      toast.error("Failed to update service")
      return
    }
    await fetchServices()
  }, [user, fetchServices])

  return { services, loading, createService, updateService, deleteService, toggleActive, refetch: fetchServices }
}
