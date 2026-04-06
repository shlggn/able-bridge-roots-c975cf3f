import * as React from "react"
import { Link } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { format, isToday, isTomorrow, startOfDay, endOfDay, subDays } from "date-fns"
import {
  Calendar, Star, DollarSign, MessageSquare, Clock,
  ArrowRight, CheckCircle2, AlertCircle, Users
} from "lucide-react"

interface DashboardBooking {
  id: string
  scheduled_at: string | null
  status: string
  duration_minutes: number | null
  mentee_name: string | null
  mentee_avatar: string | null
  service_title: string
}

interface UnreadConvo {
  id: string
  other_name: string
  other_avatar: string | null
  last_message: string | null
  unread_count: number
}

export default function MentorDashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = React.useState(true)
  const [todayBookings, setTodayBookings] = React.useState<DashboardBooking[]>([])
  const [upcomingBookings, setUpcomingBookings] = React.useState<DashboardBooking[]>([])
  const [pendingActions, setPendingActions] = React.useState<{ needsNotes: number; needsReply: number; pendingBookings: number }>({ needsNotes: 0, needsReply: 0, pendingBookings: 0 })
  const [stats, setStats] = React.useState({ totalSessions: 0, avgRating: 0, reviewCount: 0, monthEarnings: 0, allTimeEarnings: 0 })
  const [hasAvailability, setHasAvailability] = React.useState(true)
  const [unreadConvos, setUnreadConvos] = React.useState<UnreadConvo[]>([])

  React.useEffect(() => {
    if (!user) return
    loadDashboard()
  }, [user])

  async function loadDashboard() {
    if (!user) return
    setLoading(true)

    const now = new Date()
    const todayStart = startOfDay(now).toISOString()
    const todayEnd = endOfDay(now).toISOString()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

    // Fetch all in parallel
    const [bookingsRes, mentorRes, transRes, convosRes, reviewsRes, notesRes, availRes] = await Promise.all([
      // Bookings (upcoming confirmed)
      supabase
        .from("bookings")
        .select("id, scheduled_at, status, duration_minutes, mentee_id, service_id")
        .eq("mentor_id", user.id)
        .in("status", ["confirmed", "pending"])
        .gte("scheduled_at", todayStart)
        .order("scheduled_at", { ascending: true })
        .limit(20),
      // Mentor profile stats
      supabase
        .from("mentor_profiles")
        .select("total_sessions, average_rating, review_count")
        .eq("user_id", user.id)
        .single(),
      // Transactions this month
      supabase
        .from("transactions")
        .select("mentor_payout_usd, created_at")
        .eq("status", "completed"),
      // Conversations with unread
      supabase
        .from("conversations")
        .select("id, mentee_id, mentor_id")
        .eq("mentor_id", user.id),
      // Reviews needing reply
      supabase
        .from("reviews")
        .select("id")
        .eq("mentor_id", user.id)
        .is("mentor_reply", null)
        .eq("is_visible", true),
      // Completed bookings without notes
      supabase
        .from("bookings")
        .select("id")
        .eq("mentor_id", user.id)
        .eq("status", "completed")
        .limit(50),
      // Check if mentor has set availability
      supabase
        .from("availability_slots")
        .select("id", { count: "exact", head: true })
        .eq("mentor_id", user.id)
        .eq("is_recurring", true),
    ])

    // Check availability
    setHasAvailability((availRes.count || 0) > 0)

    // Enrich bookings with mentee names + service titles
    const rawBookings = bookingsRes.data || []
    const enriched: DashboardBooking[] = []
    for (const b of rawBookings) {
      const [{ data: mentee }, { data: svc }] = await Promise.all([
        supabase.from("profiles").select("full_name, avatar_url").eq("id", b.mentee_id).single(),
        supabase.from("services").select("title").eq("id", b.service_id).single(),
      ])
      enriched.push({
        id: b.id,
        scheduled_at: b.scheduled_at,
        status: b.status,
        duration_minutes: b.duration_minutes,
        mentee_name: mentee?.full_name || "Mentee",
        mentee_avatar: mentee?.avatar_url || null,
        service_title: svc?.title || "Session",
      })
    }

    const today = enriched.filter(b => b.scheduled_at && isToday(new Date(b.scheduled_at)))
    const upcoming = enriched.filter(b => b.scheduled_at && !isToday(new Date(b.scheduled_at))).slice(0, 5)
    setTodayBookings(today)
    setUpcomingBookings(upcoming)

    // Stats
    const mp = mentorRes.data
    // Calculate earnings from transactions linked to this mentor's bookings
    const allTrans = transRes.data || []
    // We need to filter by this mentor's bookings - fetch booking IDs
    const { data: mentorBookingIds } = await supabase
      .from("bookings")
      .select("id")
      .eq("mentor_id", user.id)
    const myBookingIds = new Set((mentorBookingIds || []).map(b => b.id))

    let monthEarnings = 0
    let allTimeEarnings = 0
    // Re-fetch with booking filter
    const { data: myTrans } = await supabase
      .from("transactions")
      .select("mentor_payout_usd, created_at, booking_id")
      .eq("status", "completed")
    for (const t of myTrans || []) {
      if (t.booking_id && myBookingIds.has(t.booking_id)) {
        const payout = Number(t.mentor_payout_usd) || 0
        allTimeEarnings += payout
        if (t.created_at && t.created_at >= monthStart) monthEarnings += payout
      }
    }

    setStats({
      totalSessions: mp?.total_sessions || 0,
      avgRating: mp?.average_rating || 0,
      reviewCount: mp?.review_count || 0,
      monthEarnings,
      allTimeEarnings,
    })

    // Pending actions
    const pendingBookings = rawBookings.filter(b => b.status === "pending").length
    const needsReply = (reviewsRes.data || []).length

    // Check which completed bookings lack notes
    const completedIds = (notesRes.data || []).map(b => b.id)
    let needsNotes = 0
    if (completedIds.length > 0) {
      const { data: existingNotes } = await supabase
        .from("session_notes")
        .select("booking_id")
        .in("booking_id", completedIds)
      const notedIds = new Set((existingNotes || []).map(n => n.booking_id))
      needsNotes = completedIds.filter(id => !notedIds.has(id)).length
    }
    setPendingActions({ needsNotes, needsReply, pendingBookings })

    // Unread messages
    const convos = convosRes.data || []
    const unread: UnreadConvo[] = []
    for (const c of convos.slice(0, 10)) {
      const otherId = c.mentee_id
      const [{ data: prof }, { count }, { data: lastMsg }] = await Promise.all([
        supabase.from("profiles").select("full_name, avatar_url").eq("id", otherId).single(),
        supabase.from("messages").select("*", { count: "exact", head: true }).eq("conversation_id", c.id).neq("sender_id", user.id).is("read_at", null),
        supabase.from("messages").select("content").eq("conversation_id", c.id).order("created_at", { ascending: false }).limit(1).single(),
      ])
      if ((count || 0) > 0) {
        unread.push({
          id: c.id,
          other_name: prof?.full_name || "Mentee",
          other_avatar: prof?.avatar_url || null,
          last_message: lastMsg?.content || null,
          unread_count: count || 0,
        })
      }
    }
    setUnreadConvos(unread)
    setLoading(false)
  }

  if (loading) {
    return (
      <PageLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-64" />
        </div>
      </PageLayout>
    )
  }

  const actionCount = pendingActions.needsNotes + pendingActions.needsReply + pendingActions.pendingBookings

  return (
    <PageLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2"><Calendar className="h-5 w-5 text-primary" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Total sessions</p>
                <p className="text-xl font-bold text-foreground" aria-label={`Total sessions: ${stats.totalSessions}`}>{stats.totalSessions}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-yellow-500/10 p-2"><Star className="h-5 w-5 text-yellow-500" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Rating</p>
                <p className="text-xl font-bold text-foreground" aria-label={`Average rating: ${stats.avgRating.toFixed(1)} from ${stats.reviewCount} reviews`}>
                  {stats.avgRating > 0 ? `★ ${stats.avgRating.toFixed(1)}` : "—"}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-green-500/10 p-2"><DollarSign className="h-5 w-5 text-green-600" /></div>
              <div>
                <p className="text-sm text-muted-foreground">This month</p>
                <p className="text-xl font-bold text-foreground" aria-label={`Earnings this month: $${stats.monthEarnings.toFixed(0)}`}>${stats.monthEarnings.toFixed(0)}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/10 p-2"><Users className="h-5 w-5 text-blue-500" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Today</p>
                <p className="text-xl font-bold text-foreground">{todayBookings.length} session{todayBookings.length !== 1 ? "s" : ""}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Availability Nudge */}
        {!hasAvailability && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2"><Clock className="h-5 w-5 text-primary" /></div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Set your availability</p>
                <p className="text-xs text-muted-foreground">Mentees can't book sessions until you set your weekly schedule.</p>
              </div>
              <Button variant="primary" size="sm" asChild>
                <Link to="/mentor/availability">Set Availability</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Pending Actions */}
        {actionCount > 0 && (
          <Card className="border-yellow-500/30 bg-yellow-500/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                Pending actions ({actionCount})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {pendingActions.pendingBookings > 0 && (
                <Link to="/mentor/schedule" className="flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors min-h-[44px]">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  {pendingActions.pendingBookings} booking{pendingActions.pendingBookings > 1 ? "s" : ""} need confirmation
                  <ArrowRight className="h-3 w-3 ml-auto" />
                </Link>
              )}
              {pendingActions.needsNotes > 0 && (
                <Link to="/sessions" className="flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors min-h-[44px]">
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                  {pendingActions.needsNotes} completed session{pendingActions.needsNotes > 1 ? "s" : ""} need notes
                  <ArrowRight className="h-3 w-3 ml-auto" />
                </Link>
              )}
              {pendingActions.needsReply > 0 && (
                <Link to="/mentor/profile/edit" className="flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors min-h-[44px]">
                  <Star className="h-4 w-4 text-muted-foreground" />
                  {pendingActions.needsReply} review{pendingActions.needsReply > 1 ? "s" : ""} awaiting your reply
                  <ArrowRight className="h-3 w-3 ml-auto" />
                </Link>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Schedule */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Today's Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              {todayBookings.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No sessions today. Enjoy your day! 🎉</p>
              ) : (
                <div className="space-y-3">
                  {todayBookings.map(b => (
                    <Link key={b.id} to={`/sessions`} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors min-h-[44px]">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={b.mentee_avatar || undefined} />
                        <AvatarFallback>{(b.mentee_name || "M")[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{b.mentee_name}</p>
                        <p className="text-xs text-muted-foreground truncate">{b.service_title}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">
                          {b.scheduled_at ? format(new Date(b.scheduled_at), "h:mm a") : "TBD"}
                        </p>
                        {b.duration_minutes && <p className="text-xs text-muted-foreground">{b.duration_minutes}min</p>}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              {upcomingBookings.length > 0 && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-2">UPCOMING</p>
                  {upcomingBookings.slice(0, 3).map(b => (
                    <div key={b.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-foreground">{b.mentee_name} — {b.service_title}</span>
                      <span className="text-muted-foreground text-xs">
                        {b.scheduled_at ? (isTomorrow(new Date(b.scheduled_at)) ? "Tomorrow" : format(new Date(b.scheduled_at), "MMM d")) : "TBD"}
                      </span>
                    </div>
                  ))}
                  <Link to="/mentor/schedule" className="text-xs text-primary hover:underline mt-1 inline-block">View full schedule →</Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Unread Messages */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Messages</CardTitle>
                <Link to="/messages">
                  <Button variant="ghost" size="sm">View all</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {unreadConvos.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">All caught up! No unread messages.</p>
              ) : (
                <div className="space-y-3">
                  {unreadConvos.map(c => (
                    <Link key={c.id} to="/messages" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors min-h-[44px]">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={c.other_avatar || undefined} />
                        <AvatarFallback>{(c.other_name)[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{c.other_name}</p>
                        <p className="text-xs text-muted-foreground truncate">{c.last_message || "New message"}</p>
                      </div>
                      <Badge variant="default" className="text-xs">{c.unread_count}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageLayout>
  )
}
