import * as React from "react"
import { Link } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import { useFeatureFlag } from "@/hooks/useFeatureFlag"
import { supabase } from "@/integrations/supabase/client"
import { format, isToday, isTomorrow, isPast } from "date-fns"
import {
  Search, Calendar, MessageSquare, Target,
  CheckCircle2, Circle, ArrowRight, Sparkles
} from "lucide-react"

interface NextSession {
  id: string
  scheduled_at: string
  duration_minutes: number | null
  mentor_name: string | null
  mentor_avatar: string | null
  service_title: string
}

interface GoalProgress {
  total: number
  completed: number
}

interface ChecklistItem {
  key: string
  label: string
  done: boolean
  link: string
}

export default function MenteeHome() {
  const { user, profile } = useAuth()
  const goalsEnabled = useFeatureFlag("feature_goals")
  const [loading, setLoading] = React.useState(true)
  const [nextSession, setNextSession] = React.useState<NextSession | null>(null)
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [goalProgress, setGoalProgress] = React.useState<GoalProgress>({ total: 0, completed: 0 })
  const [checklist, setChecklist] = React.useState<ChecklistItem[]>([])
  const [checklistDismissed, setChecklistDismissed] = React.useState(
    () => localStorage.getItem("checklist_dismissed") === "true"
  )

  const firstName = profile?.full_name?.split(" ")[0] || "there"

  React.useEffect(() => {
    if (!user) return
    loadHome()
  }, [user])

  async function loadHome() {
    if (!user) return
    setLoading(true)

    const now = new Date().toISOString()

    const [bookingsRes, convosRes, goalsRes, milestonesRes] = await Promise.all([
      // Next upcoming session
      supabase
        .from("bookings")
        .select("id, scheduled_at, duration_minutes, mentor_id, service_id")
        .eq("mentee_id", user.id)
        .eq("status", "confirmed")
        .gte("scheduled_at", now)
        .order("scheduled_at", { ascending: true })
        .limit(1),
      // Conversations for unread count
      supabase
        .from("conversations")
        .select("id")
        .eq("mentee_id", user.id),
      // Goals
      supabase
        .from("goals")
        .select("id, status")
        .eq("mentee_id", user.id),
      // Milestones for progress
      supabase
        .from("milestones")
        .select("id, is_complete, goal_id"),
    ])

    // Next session enrichment
    const nextBooking = bookingsRes.data?.[0]
    if (nextBooking) {
      const [{ data: mentorProf }, { data: svc }, { data: mentorP }] = await Promise.all([
        supabase.from("mentor_profiles").select("avatar_url").eq("user_id", nextBooking.mentor_id).single(),
        supabase.from("services").select("title").eq("id", nextBooking.service_id).single(),
        supabase.from("profiles").select("full_name").eq("id", nextBooking.mentor_id).single(),
      ])
      setNextSession({
        id: nextBooking.id,
        scheduled_at: nextBooking.scheduled_at!,
        duration_minutes: nextBooking.duration_minutes,
        mentor_name: mentorP?.full_name || "Mentor",
        mentor_avatar: mentorProf?.avatar_url || null,
        service_title: svc?.title || "Session",
      })
    }

    // Unread messages
    let totalUnread = 0
    const convos = convosRes.data || []
    if (convos.length > 0) {
      const { count } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .in("conversation_id", convos.map(c => c.id))
        .neq("sender_id", user.id)
        .is("read_at", null)
      totalUnread = count || 0
    }
    setUnreadCount(totalUnread)

    // Goal progress
    const goals = goalsRes.data || []
    const myGoalIds = new Set(goals.map(g => g.id))
    const allMilestones = (milestonesRes.data || []).filter(m => myGoalIds.has(m.goal_id))
    setGoalProgress({
      total: allMilestones.length,
      completed: allMilestones.filter(m => m.is_complete).length,
    })

    // Getting started checklist
    const hasGoals = goals.length > 0
    const hasBooking = !!(bookingsRes.data && bookingsRes.data.length > 0) ||
      !!(await supabase.from("bookings").select("id", { count: "exact", head: true }).eq("mentee_id", user.id)).count
    const profileComplete = !!(profile?.full_name && profile?.goals && profile.goals.length > 0)

    const items: ChecklistItem[] = [
      { key: "profile", label: "Complete your profile", done: profileComplete, link: "/onboarding" },
      { key: "discover", label: "Browse mentors", done: hasBooking, link: "/discover" },
      { key: "book", label: "Book your first session", done: !!hasBooking, link: "/discover" },
    ]
    if (goalsEnabled) {
      items.push({ key: "goal", label: "Set a career goal", done: hasGoals, link: "/goals" })
    }
    setChecklist(items)
    setLoading(false)
  }

  const dismissChecklist = () => {
    setChecklistDismissed(true)
    localStorage.setItem("checklist_dismissed", "true")
  }

  const allChecklistDone = checklist.every(c => c.done)
  const showChecklist = !checklistDismissed && !allChecklistDone && checklist.length > 0

  if (loading) {
    return (
      <PageLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-32" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </div>
      </PageLayout>
    )
  }

  const sessionDate = nextSession ? new Date(nextSession.scheduled_at) : null
  const sessionLabel = sessionDate
    ? isToday(sessionDate) ? "Today" : isTomorrow(sessionDate) ? "Tomorrow" : format(sessionDate, "EEEE, MMM d")
    : null

  return (
    <PageLayout>
      <div className="space-y-8 max-w-2xl mx-auto">
        {/* Greeting */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-muted-foreground mt-1">Here's what's happening.</p>
        </div>

        {/* Next Session */}
        {nextSession ? (
          <Card className="border-primary/20">
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">Next session</p>
              <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={nextSession.mentor_avatar || undefined} />
                  <AvatarFallback>{(nextSession.mentor_name || "M")[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground">{nextSession.service_title}</p>
                  <p className="text-sm text-muted-foreground">
                    with {nextSession.mentor_name} · {sessionLabel} at {format(sessionDate!, "h:mm a")}
                    {nextSession.duration_minutes && ` · ${nextSession.duration_minutes}min`}
                  </p>
                </div>
                <Link to="/sessions">
                  <Button variant="secondary" size="sm" className="shrink-0">View</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-secondary/30 border-border">
            <CardContent className="p-5 text-center">
              <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" aria-hidden="true" />
              <p className="font-medium text-foreground mb-1">No upcoming sessions</p>
              <p className="text-sm text-muted-foreground mb-3">Find a mentor and book your first session.</p>
              <Link to="/discover">
                <Button variant="primary" size="sm">Find a Mentor</Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link to="/discover" className="block">
            <Card className="hover:border-primary/30 transition-colors h-full">
              <CardContent className="p-4 flex items-center gap-3 min-h-[72px]">
                <div className="rounded-lg bg-primary/10 p-2.5 shrink-0">
                  <Search className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium text-foreground text-sm">Find Mentors</p>
                  <p className="text-xs text-muted-foreground">Browse & book</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/sessions" className="block">
            <Card className="hover:border-primary/30 transition-colors h-full">
              <CardContent className="p-4 flex items-center gap-3 min-h-[72px]">
                <div className="rounded-lg bg-primary/10 p-2.5 shrink-0">
                  <Calendar className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium text-foreground text-sm">Sessions</p>
                  <p className="text-xs text-muted-foreground">Past & upcoming</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/messages" className="block">
            <Card className="hover:border-primary/30 transition-colors h-full">
              <CardContent className="p-4 flex items-center gap-3 min-h-[72px]">
                <div className="rounded-lg bg-primary/10 p-2.5 shrink-0">
                  <MessageSquare className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-medium text-foreground text-sm">Messages</p>
                  <p className="text-xs text-muted-foreground">
                    {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {goalsEnabled ? (
            <Link to="/goals" className="block">
              <Card className="hover:border-primary/30 transition-colors h-full">
                <CardContent className="p-4 flex items-center gap-3 min-h-[72px]">
                  <div className="rounded-lg bg-primary/10 p-2.5 shrink-0">
                    <Target className="h-5 w-5 text-primary" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">Goals</p>
                    <p className="text-xs text-muted-foreground">Track progress</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ) : (
            <Link to="/discover/saved" className="block">
              <Card className="hover:border-primary/30 transition-colors h-full">
                <CardContent className="p-4 flex items-center gap-3 min-h-[72px]">
                  <div className="rounded-lg bg-primary/10 p-2.5 shrink-0">
                    <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground text-sm">Saved</p>
                    <p className="text-xs text-muted-foreground">Your mentors</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )}
        </div>

        {/* Progress Nudge */}
        {goalsEnabled && goalProgress.total > 0 && (
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-foreground">Your progress</p>
                <Link to="/progress" className="text-xs text-primary hover:underline flex items-center gap-1">
                  Details <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <Progress
                value={goalProgress.total > 0 ? (goalProgress.completed / goalProgress.total) * 100 : 0}
                className="h-2 mb-2"
                aria-label={`${goalProgress.completed} of ${goalProgress.total} milestones completed`}
              />
              <p className="text-xs text-muted-foreground">
                {goalProgress.completed} of {goalProgress.total} milestone{goalProgress.total !== 1 ? "s" : ""} completed
              </p>
            </CardContent>
          </Card>
        )}

        {/* Getting Started Checklist */}
        {showChecklist && (
          <Card className="bg-secondary/20 border-border">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-semibold text-foreground text-sm">Getting started</p>
                  <p className="text-xs text-muted-foreground">
                    {checklist.filter(c => c.done).length} of {checklist.length} done
                  </p>
                </div>
                <button
                  onClick={dismissChecklist}
                  className="text-xs text-muted-foreground hover:text-foreground min-h-[44px] px-2"
                  aria-label="Dismiss getting started checklist"
                >
                  Dismiss
                </button>
              </div>
              <ul className="space-y-2">
                {checklist.map(item => (
                  <li key={item.key}>
                    <Link
                      to={item.done ? "#" : item.link}
                      className={`flex items-center gap-3 p-2 rounded-lg text-sm min-h-[44px] transition-colors ${
                        item.done
                          ? "text-muted-foreground"
                          : "text-foreground hover:bg-muted/50"
                      }`}
                      aria-label={`${item.label} — ${item.done ? "completed" : "not completed"}`}
                    >
                      {item.done ? (
                        <CheckCircle2 className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden="true" />
                      )}
                      <span className={item.done ? "line-through" : ""}>{item.label}</span>
                      {!item.done && <ArrowRight className="h-3 w-3 ml-auto text-muted-foreground" />}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </PageLayout>
  )
}
