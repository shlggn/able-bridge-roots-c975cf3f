import * as React from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import type { User, Session } from "@supabase/supabase-js"

interface Profile {
  id: string
  role: string
  full_name: string | null
  avatar_url: string | null
  onboarding_complete: boolean | null
  disability_types: string[] | null
  disability_visibility: string | null
  communication_prefs: string[] | null
  goals: string[] | null
  experience_level: string | null
}

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
})

export function useAuth() {
  return React.useContext(AuthContext)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null)
  const [session, setSession] = React.useState<Session | null>(null)
  const [profile, setProfile] = React.useState<Profile | null>(null)
  const [loading, setLoading] = React.useState(true)

  const fetchProfile = React.useCallback(async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("id, role, full_name, avatar_url, onboarding_complete, disability_types, disability_visibility, communication_prefs, goals, experience_level")
      .eq("id", userId)
      .single()
    setProfile(data as Profile | null)
  }, [])

  React.useEffect(() => {
    // Set up auth listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) {
          // Use setTimeout to avoid Supabase deadlock
          setTimeout(() => fetchProfile(session.user.id), 0)
        } else {
          setProfile(null)
        }
        setLoading(false)
      }
    )

    // THEN check existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [fetchProfile])

  const signOut = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setSession(null)
    setProfile(null)
  }

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id)
  }

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

// Route guard component
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  React.useEffect(() => {
    if (!loading && !user) {
      navigate("/login", { replace: true })
    }
  }, [user, loading, navigate])

  if (loading) return <div className="flex min-h-screen items-center justify-center"><span className="text-muted-foreground">Loading…</span></div>
  if (!user) return null

  return <>{children}</>
}

// Redirect if already authenticated
export function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()

  React.useEffect(() => {
    if (!loading && user && profile) {
      if (!profile.onboarding_complete) {
        navigate("/onboarding", { replace: true })
      } else {
        // Check if user has admin role and redirect accordingly
        supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle()
          .then(({ data }) => {
            if (data) {
              navigate("/admin", { replace: true })
            } else if (profile.role === "mentor" || profile.role === "both") {
              navigate("/mentor/dashboard", { replace: true })
            } else {
              navigate("/", { replace: true })
            }
          })
      }
    }
  }, [user, profile, loading, navigate])

  if (loading) return <div className="flex min-h-screen items-center justify-center"><span className="text-muted-foreground">Loading…</span></div>
  if (user) return null

  return <>{children}</>
}
