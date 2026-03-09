import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"

export interface PackageData {
  id: string
  mentor_id: string
  service_id: string
  title: string
  description: string | null
  session_count: number
  package_price_usd: number
  expiry_months: number | null
  is_active: boolean
  booking_count: number
  created_at: string
  service_title?: string
  service_price?: number
}

export function usePackages() {
  const { user } = useAuth()
  const [packages, setPackages] = React.useState<PackageData[]>([])
  const [loading, setLoading] = React.useState(true)

  const fetchPackages = React.useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data } = await supabase
      .from("service_packages")
      .select("*, services(title, price_usd)")
      .eq("mentor_id", user.id)
      .order("created_at", { ascending: false })

    if (data) {
      setPackages(data.map((p: any) => ({
        ...p,
        service_title: p.services?.title,
        service_price: p.services?.price_usd ? Number(p.services.price_usd) : 0,
      })))
    }
    setLoading(false)
  }, [user])

  React.useEffect(() => { fetchPackages() }, [fetchPackages])

  const createPackage = React.useCallback(async (pkg: {
    service_id: string; title: string; description?: string;
    session_count: number; package_price_usd: number; expiry_months?: number | null;
  }) => {
    if (!user) return null
    const { data, error } = await supabase
      .from("service_packages")
      .insert({ mentor_id: user.id, ...pkg })
      .select()
      .single()
    if (error) { toast.error("Failed to create package"); return null }
    toast.success("Package created!")
    await fetchPackages()
    return data
  }, [user, fetchPackages])

  const togglePackage = React.useCallback(async (id: string, active: boolean) => {
    if (!user) return
    const { error } = await supabase
      .from("service_packages")
      .update({ is_active: active })
      .eq("id", id)
      .eq("mentor_id", user.id)
    if (error) { toast.error("Failed to update"); return }
    await fetchPackages()
  }, [user, fetchPackages])

  const deletePackage = React.useCallback(async (id: string) => {
    if (!user) return
    const { error } = await supabase
      .from("service_packages")
      .delete()
      .eq("id", id)
      .eq("mentor_id", user.id)
    if (error) { toast.error("Failed to delete"); return }
    toast.success("Package deleted")
    await fetchPackages()
  }, [user, fetchPackages])

  return { packages, loading, createPackage, togglePackage, deletePackage, refetch: fetchPackages }
}
