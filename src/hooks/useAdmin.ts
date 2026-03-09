import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"

interface AdminState {
  isAdmin: boolean
  loading: boolean
}

export function useAdmin(): AdminState & { adminCall: (action: string, params?: Record<string, unknown>) => Promise<any> } {
  const { user, session } = useAuth()
  const [isAdmin, setIsAdmin] = React.useState(false)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!user || !session) { setLoading(false); return }
    async function check() {
      try {
        const { data, error } = await supabase.functions.invoke("check-admin", {
          headers: { Authorization: `Bearer ${session!.access_token}` },
        })
        setIsAdmin(data?.is_admin === true)
      } catch {
        setIsAdmin(false)
      }
      setLoading(false)
    }
    check()
  }, [user, session])

  const adminCall = React.useCallback(async (action: string, params?: Record<string, unknown>) => {
    if (!session) throw new Error("Not authenticated")
    const { data, error } = await supabase.functions.invoke("admin-api", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: { action, params },
    })
    if (error) throw error
    return data
  }, [session])

  return { isAdmin, loading, adminCall }
}
