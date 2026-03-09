import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface DiscountCode {
  id: string
  mentor_id: string
  code: string
  discount_type: string
  discount_value: number
  service_id: string | null
  max_uses: number | null
  uses_count: number
  per_mentee_limit: number | null
  expires_at: string | null
  is_active: boolean
  created_at: string
}

export function useDiscountCodes() {
  const { user } = useAuth()
  const [codes, setCodes] = React.useState<DiscountCode[]>([])
  const [loading, setLoading] = React.useState(true)

  const fetchCodes = React.useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data } = await supabase
      .from("discount_codes")
      .select("*")
      .eq("mentor_id", user.id)
      .order("created_at", { ascending: false })
    if (data) setCodes(data as DiscountCode[])
    setLoading(false)
  }, [user])

  React.useEffect(() => { fetchCodes() }, [fetchCodes])

  const createCode = React.useCallback(async (code: Omit<DiscountCode, "id" | "mentor_id" | "uses_count" | "created_at">) => {
    if (!user) return null
    const { data, error } = await supabase
      .from("discount_codes")
      .insert({ mentor_id: user.id, ...code })
      .select()
      .single()
    if (error) {
      if (error.message.includes("unique")) toast.error("Code already exists")
      else toast.error("Failed to create code")
      return null
    }
    toast.success("Discount code created!")
    await fetchCodes()
    return data
  }, [user, fetchCodes])

  const toggleCode = React.useCallback(async (id: string, active: boolean) => {
    if (!user) return
    const { error } = await supabase
      .from("discount_codes")
      .update({ is_active: active })
      .eq("id", id)
      .eq("mentor_id", user.id)
    if (error) { toast.error("Failed to update"); return }
    await fetchCodes()
  }, [user, fetchCodes])

  const deleteCode = React.useCallback(async (id: string) => {
    if (!user) return
    const { error } = await supabase
      .from("discount_codes")
      .delete()
      .eq("id", id)
      .eq("mentor_id", user.id)
    if (error) { toast.error("Failed to delete"); return }
    toast.success("Code deleted")
    await fetchCodes()
  }, [user, fetchCodes])

  return { codes, loading, createCode, toggleCode, deleteCode, refetch: fetchCodes }
}
