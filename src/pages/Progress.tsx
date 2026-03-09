import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useFeatureFlag } from "@/hooks/useFeatureFlag"
import { supabase } from "@/integrations/supabase/client"
import { useQuery } from "@tanstack/react-query"
import { PageLayout } from "@/components/PageLayout"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, Target, CheckCircle, Star, Activity } from "lucide-react"

function useProgressData() {
  const { user } = useAuth()

  const sessionsQuery = useQuery({
    queryKey: ["progress-sessions", user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from("bookings")
        .select("*", { count: "exact", head: true })
        .eq("mentee_id", user!.id)
        .eq("status", "completed")
      return count || 0
    },
    enabled: !!user,
  })

  const goalsQuery = useQuery({
    queryKey: ["progress-goals", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("goals")
        .select("status")
        .eq("mentee_id", user!.id)
      const active = (data || []).filter((g: any) => g.status === "active").length
      const completed = (data || []).filter((g: any) => g.status === "completed").length
      return { active, completed }
    },
    enabled: !!user,
  })

  const activityQuery = useQuery({
    queryKey: ["progress-activity", user?.id],
    queryFn: async () => {
      const items: { type: string; description: string; date: string }[] = []

      // Recent completed bookings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("completed_at, mentor_id, service_id")
        .eq("mentee_id", user!.id)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(5)
      for (const b of bookings || []) {
        items.push({ type: "session", description: "Attended a mentorship session", date: b.completed_at || "" })
      }

      // Recent completed milestones
      const { data: milestones } = await supabase
        .from("milestones")
        .select("title, completed_at, goal_id")
        .eq("is_complete", true)
        .order("completed_at", { ascending: false })
        .limit(5)
      for (const m of milestones || []) {
        if (m.completed_at) items.push({ type: "milestone", description: `Completed milestone: ${m.title}`, date: m.completed_at })
      }

      // Recent reviews
      const { data: reviews } = await supabase
        .from("reviews")
        .select("created_at, mentor_id")
        .eq("mentee_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(3)
      for (const r of reviews || []) {
        items.push({ type: "review", description: "Left a review", date: r.created_at || "" })
      }

      // Completed goals
      const { data: goals } = await supabase
        .from("goals")
        .select("title, completed_at")
        .eq("mentee_id", user!.id)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(3)
      for (const g of goals || []) {
        if (g.completed_at) items.push({ type: "goal", description: `Completed goal: ${g.title}`, date: g.completed_at })
      }

      return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 15)
    },
    enabled: !!user,
  })

  return {
    sessions: sessionsQuery.data || 0,
    goals: goalsQuery.data || { active: 0, completed: 0 },
    activity: activityQuery.data || [],
    isLoading: sessionsQuery.isLoading,
  }
}

const iconMap: Record<string, React.ElementType> = {
  session: CalendarDays,
  milestone: CheckCircle,
  goal: Target,
  review: Star,
}

function relativeDate(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`
  return `${Math.floor(days / 30)} months ago`
}

export default function ProgressPage() {
  const navigate = useNavigate()
  const featureEnabled = useFeatureFlag("feature_goals")
  const { sessions, goals, activity, isLoading } = useProgressData()

  React.useEffect(() => {
    if (featureEnabled === false) navigate("/discover", { replace: true })
  }, [featureEnabled, navigate])

  if (featureEnabled === null || featureEnabled === false) {
    return <PageLayout><div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">Loading…</div></PageLayout>
  }

  return (
    <PageLayout>
      <h1 className="text-2xl font-extrabold text-foreground mb-8">Your Progress</h1>

      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <Card className="p-5 text-center">
          <CalendarDays className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-bold text-foreground">{sessions}</p>
          <p className="text-sm text-muted-foreground">Sessions attended</p>
        </Card>
        <Card className="p-5 text-center">
          <Target className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-bold text-foreground">{goals.active} <span className="text-muted-foreground text-sm font-normal">active</span> · {goals.completed} <span className="text-muted-foreground text-sm font-normal">completed</span></p>
          <p className="text-sm text-muted-foreground">Goals</p>
        </Card>
        <Card className="p-5 text-center">
          <Activity className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-2xl font-bold text-foreground">{activity.length}</p>
          <p className="text-sm text-muted-foreground">Recent activities</p>
        </Card>
      </div>

      <h2 className="text-lg font-bold text-foreground mb-4">Recent Activity</h2>
      {activity.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center">Your progress will appear here after your first session.</p>
      ) : (
        <div className="relative border-l-2 border-border ml-4 pl-6 space-y-6">
          {activity.map((item, i) => {
            const Icon = iconMap[item.type] || Activity
            return (
              <div key={i} className="relative">
                <div className="absolute -left-[calc(1.5rem+9px)] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-secondary border border-border">
                  <Icon className="h-3 w-3 text-primary" aria-hidden="true" />
                </div>
                <p className="text-sm text-foreground">{item.description}</p>
                <p className="text-xs text-muted-foreground">{relativeDate(item.date)}</p>
              </div>
            )
          })}
        </div>
      )}
    </PageLayout>
  )
}
