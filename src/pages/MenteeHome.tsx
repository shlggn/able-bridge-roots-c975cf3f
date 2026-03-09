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
import { format, isToday, isTomorrow } from "date-fns"
import {
  Search, Calendar, MessageSquare, Target,
  CheckCircle2, Circle, ArrowRight, Sparkles
} from "lucide-react"

/* ── Types ── */
interface NextSession {
  id: string
  scheduled_at: string
  duration_minutes: number | null
  mentor_name: string | null
  mentor_avatar: string | null
  service_title: string
}

interface GoalProgress { total: number; completed: number }

interface ChecklistItem {
  key: string; label: string; done: boolean; link: string
}

/* ── Greeting helper ── */
function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}

/* ── Data hook ── */
function useMenteeHomeData() {
  const { user, profile } = useAuth()
  const goalsEnabled = useFeatureFlag("feature_goals")
  const [loading, setLoading] = React.useState(true)
  const [nextSession, setNextSession] = React.useState<NextSession | null>(null)
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [goalProgress, setGoalProgress] = React.useState<GoalProgress>({ total: 0, completed: 0 })
  const [checklist, setChecklist] = React.useState<ChecklistItem[]>([])

  React.useEffect(() => {
    if (!user) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function load() {
    if (!user) return
    setLoading(true)
    const now = new Date().toISOString()

    const [bookingsRes, convosRes, goalsRes, milestonesRes] = await Promise.all([
      supabase.from("bookings").select("id, scheduled_at, duration_minutes, mentor_id, service_id")
        .eq("mentee_id", user.id).eq("status", "confirmed").gte("scheduled_at", now)
        .order("scheduled_at", { ascending: true }).limit(1),
      supabase.from("conversations").select("id").eq("mentee_id", user.id),
      supabase.from("goals").select("id, status").eq("mentee_id", user.id),
      supabase.from("milestones").select("id, is_complete, goal_id"),
    ])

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

    let totalUnread = 0
    const convos = convosRes.data || []
    if (convos.length > 0) {
      const { count } = await supabase.from("messages")
        .select("*", { count: "exact", head: true })
        .in("conversation_id", convos.map(c => c.id))
        .neq("sender_id", user.id).is("read_at", null)
      totalUnread = count || 0
    }
    setUnreadCount(totalUnread)

    const goals = goalsRes.data || []
    const myGoalIds = new Set(goals.map(g => g.id))
    const allMilestones = (milestonesRes.data || []).filter(m => myGoalIds.has(m.goal_id))
    setGoalProgress({ total: allMilestones.length, completed: allMilestones.filter(m => m.is_complete).length })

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

  return { loading, nextSession, unreadCount, goalProgress, checklist, goalsEnabled, profile }
}

/* ── Sub-components ── */

function NextSessionCard({ session }: { session: NextSession }) {
  const sessionDate = new Date(session.scheduled_at)
  const dayLabel = isToday(sessionDate) ? "Today" : isTomorrow(sessionDate) ? "Tomorrow" : format(sessionDate, "EEEE, MMM d")

  return (
    <Card className="border-primary/20 bg-secondary/30">
      <CardContent className="p-6">
        <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-4">
          Up next
        </p>
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14 ring-2 ring-primary/20">
            <AvatarImage src={session.mentor_avatar || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
              {(session.mentor_name || "M")[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-base">{session.service_title}</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              with {session.mentor_name}
            </p>
            <p className="text-sm text-muted-foreground">
              {dayLabel} at {format(sessionDate, "h:mm a")}
              {session.duration_minutes && ` · ${session.duration_minutes} min`}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <Link to="/sessions">
            <Button variant="primary" size="sm" className="w-full sm:w-auto">
              View Session
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

function EmptySessionCard() {
  return (
    <Card className="bg-secondary/20 border-dashed border-2 border-border">
      <CardContent className="p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Calendar className="h-7 w-7 text-primary" aria-hidden="true" />
        </div>
        <p className="font-semibold text-foreground text-lg mb-1">No upcoming sessions</p>
        <p className="text-sm text-muted-foreground mb-5 max-w-xs mx-auto">
          When you're ready, browse mentors who understand your journey and book at your own pace.
        </p>
        <Link to="/discover">
          <Button variant="primary" size="default">Find a Mentor</Button>
        </Link>
      </CardContent>
    </Card>
  )
}

const quickActions = [
  { to: "/discover", icon: Search, title: "Find Mentors", desc: "Browse & book" },
  { to: "/sessions", icon: Calendar, title: "Sessions", desc: "Past & upcoming" },
] as const

function QuickActions({ unreadCount, goalsEnabled }: { unreadCount: number; goalsEnabled: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {quickActions.map(({ to, icon: Icon, title, desc }) => (
        <Link key={to} to={to} className="block group">
          <Card className="h-full transition-all duration-200 group-hover:border-primary/30 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
            <CardContent className="p-4 flex items-center gap-3 min-h-[80px]">
              <div className="rounded-xl bg-primary/10 p-3 shrink-0 transition-colors group-hover:bg-primary/15">
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-foreground text-sm">{title}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
      <Link to="/messages" className="block group">
        <Card className="h-full transition-all duration-200 group-hover:border-primary/30 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
          <CardContent className="p-4 flex items-center gap-3 min-h-[80px]">
            <div className="relative rounded-xl bg-primary/10 p-3 shrink-0 transition-colors group-hover:bg-primary/15">
              <MessageSquare className="h-5 w-5 text-primary" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>
            <div>
              <p className="font-semibold text-foreground text-sm">Messages</p>
              <p className="text-xs text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
          </CardContent>
        </Card>
      </Link>
      {goalsEnabled ? (
        <Link to="/goals" className="block group">
          <Card className="h-full transition-all duration-200 group-hover:border-primary/30 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
            <CardContent className="p-4 flex items-center gap-3 min-h-[80px]">
              <div className="rounded-xl bg-primary/10 p-3 shrink-0 transition-colors group-hover:bg-primary/15">
                <Target className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-foreground text-sm">Goals</p>
                <p className="text-xs text-muted-foreground">Track progress</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      ) : (
        <Link to="/discover/saved" className="block group">
          <Card className="h-full transition-all duration-200 group-hover:border-primary/30 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-ring">
            <CardContent className="p-4 flex items-center gap-3 min-h-[80px]">
              <div className="rounded-xl bg-primary/10 p-3 shrink-0 transition-colors group-hover:bg-primary/15">
                <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <div>
                <p className="font-semibold text-foreground text-sm">Saved</p>
                <p className="text-xs text-muted-foreground">Your mentors</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      )}
    </div>
  )
}

function ProgressNudge({ goalProgress }: { goalProgress: GoalProgress }) {
  if (goalProgress.total === 0) return null
  const pct = Math.round((goalProgress.completed / goalProgress.total) * 100)

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="text-sm font-semibold text-foreground">Your progress</p>
          </div>
          <Link to="/progress" className="text-xs text-primary hover:underline flex items-center gap-1 min-h-[44px] px-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <Progress
          value={pct}
          className="h-2.5 mb-2"
          aria-label={`${goalProgress.completed} of ${goalProgress.total} milestones completed`}
        />
        <p className="text-xs text-muted-foreground">
          {goalProgress.completed} of {goalProgress.total} milestone{goalProgress.total !== 1 ? "s" : ""} completed
          {pct === 100 && " 🎉"}
        </p>
      </CardContent>
    </Card>
  )
}

function GettingStarted({ checklist, onDismiss }: { checklist: ChecklistItem[]; onDismiss: () => void }) {
  const doneCount = checklist.filter(c => c.done).length

  return (
    <Card className="border-primary/10 bg-secondary/20">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-2">
          <div>
            <p className="font-semibold text-foreground">Getting started</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {doneCount} of {checklist.length} complete — you're doing great!
            </p>
          </div>
          <button
            onClick={onDismiss}
            className="text-xs text-muted-foreground hover:text-foreground min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-muted/50 transition-colors"
            aria-label="Dismiss getting started checklist"
          >
            Dismiss
          </button>
        </div>
        {/* Mini progress bar */}
        <div className="h-1.5 w-full rounded-full bg-border mb-4 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${(doneCount / checklist.length) * 100}%` }}
          />
        </div>
        <ul className="space-y-1">
          {checklist.map(item => (
            <li key={item.key}>
              <Link
                to={item.done ? "#" : item.link}
                className={`flex items-center gap-3 px-3 py-3 rounded-xl text-sm min-h-[48px] transition-colors ${
                  item.done
                    ? "text-muted-foreground"
                    : "text-foreground hover:bg-muted/50"
                }`}
                aria-label={`${item.label} — ${item.done ? "completed" : "not completed"}`}
                tabIndex={item.done ? -1 : 0}
              >
                {item.done ? (
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/50 shrink-0" aria-hidden="true" />
                )}
                <span className={item.done ? "line-through" : "font-medium"}>{item.label}</span>
                {!item.done && <ArrowRight className="h-4 w-4 ml-auto text-muted-foreground" />}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/* ── Main page ── */
export default function MenteeHome() {
  const { loading, nextSession, unreadCount, goalProgress, checklist, goalsEnabled, profile } = useMenteeHomeData()

  const [checklistDismissed, setChecklistDismissed] = React.useState(
    () => localStorage.getItem("checklist_dismissed") === "true"
  )
  const dismissChecklist = () => {
    setChecklistDismissed(true)
    localStorage.setItem("checklist_dismissed", "true")
  }

  const firstName = profile?.full_name?.split(" ")[0] || "there"
  const allChecklistDone = checklist.every(c => c.done)
  const showChecklist = !checklistDismissed && !allChecklistDone && checklist.length > 0

  if (loading) {
    return (
      <PageLayout>
        <div className="space-y-6 max-w-2xl mx-auto">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-36 rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="space-y-8 max-w-2xl mx-auto pb-8">
        {/* ── Greeting ── */}
        <header className="pt-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {getGreeting()}, {firstName} 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-base">
            Here's what's happening for you.
          </p>
        </header>

        {/* ── Next Session ── */}
        {nextSession ? (
          <NextSessionCard session={nextSession} />
        ) : (
          <EmptySessionCard />
        )}

        {/* ── Quick Actions ── */}
        <section aria-label="Quick actions">
          <QuickActions unreadCount={unreadCount} goalsEnabled={goalsEnabled} />
        </section>

        {/* ── Progress ── */}
        {goalsEnabled && <ProgressNudge goalProgress={goalProgress} />}

        {/* ── Getting Started ── */}
        {showChecklist && (
          <GettingStarted checklist={checklist} onDismiss={dismissChecklist} />
        )}
      </div>
    </PageLayout>
  )
}
