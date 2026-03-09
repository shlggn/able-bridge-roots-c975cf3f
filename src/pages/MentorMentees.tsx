import * as React from "react"
import { Link } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/EmptyState"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { format } from "date-fns"
import { Users, MessageSquare } from "lucide-react"

interface MenteeRecord {
  mentee_id: string
  full_name: string | null
  avatar_url: string | null
  total_sessions: number
  last_session_at: string | null
  statuses: string[]
}

export default function MentorMentees() {
  const { user } = useAuth()
  const [mentees, setMentees] = React.useState<MenteeRecord[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!user) return
    loadMentees()
  }, [user])

  async function loadMentees() {
    if (!user) return
    setLoading(true)

    const { data: bookings } = await supabase
      .from("bookings")
      .select("mentee_id, status, scheduled_at")
      .eq("mentor_id", user.id)
      .order("scheduled_at", { ascending: false })

    if (!bookings || bookings.length === 0) {
      setMentees([])
      setLoading(false)
      return
    }

    // Group by mentee
    const menteeMap = new Map<string, { total: number; lastAt: string | null; statuses: string[] }>()
    for (const b of bookings) {
      const prev = menteeMap.get(b.mentee_id) || { total: 0, lastAt: null, statuses: [] }
      prev.total++
      if (!prev.statuses.includes(b.status)) prev.statuses.push(b.status)
      if (b.scheduled_at && (!prev.lastAt || b.scheduled_at > prev.lastAt)) prev.lastAt = b.scheduled_at
      menteeMap.set(b.mentee_id, prev)
    }

    const ids = Array.from(menteeMap.keys())
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", ids)

    const profileMap = new Map((profiles || []).map(p => [p.id, p]))

    const records: MenteeRecord[] = ids.map(id => {
      const info = menteeMap.get(id)!
      const prof = profileMap.get(id)
      return {
        mentee_id: id,
        full_name: prof?.full_name || null,
        avatar_url: prof?.avatar_url || null,
        total_sessions: info.total,
        last_session_at: info.lastAt,
        statuses: info.statuses,
      }
    })

    // Sort by most recent session
    records.sort((a, b) => {
      if (!a.last_session_at) return 1
      if (!b.last_session_at) return -1
      return new Date(b.last_session_at).getTime() - new Date(a.last_session_at).getTime()
    })

    setMentees(records)
    setLoading(false)
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">My Mentees</h1>
        <p className="text-sm text-muted-foreground">Everyone who has booked a session with you.</p>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
          </div>
        ) : mentees.length === 0 ? (
          <EmptyState
            icon={Users}
            heading="No mentees yet"
            description="Once someone books a session with you, they'll appear here."
          />
        ) : (
          <div className="space-y-3">
            {mentees.map(m => {
              const hasUpcoming = m.statuses.includes("confirmed")
              return (
                <Card key={m.mentee_id}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={m.avatar_url || undefined} />
                      <AvatarFallback>{(m.full_name || "M")[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">{m.full_name || "Mentee"}</p>
                      <p className="text-sm text-muted-foreground">
                        {m.total_sessions} session{m.total_sessions !== 1 ? "s" : ""}
                        {m.last_session_at && ` · Last: ${format(new Date(m.last_session_at), "MMM d, yyyy")}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {hasUpcoming && <Badge variant="secondary" className="text-xs">Upcoming</Badge>}
                      <Link to="/messages" className="rounded-lg p-2 hover:bg-muted transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center" aria-label={`Message ${m.full_name || "mentee"}`}>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </PageLayout>
  )
}
