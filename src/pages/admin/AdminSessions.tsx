import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { format } from "date-fns"
import { Search } from "lucide-react"

const STATUS_BADGE: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  confirmed: "default",
  pending: "secondary",
  cancelled: "outline",
  completed: "secondary",
  no_show: "destructive",
}

export default function AdminSessions() {
  const { adminCall } = useAdmin()
  const [sessions, setSessions] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("all")

  const fetchSessions = React.useCallback(async () => {
    setLoading(true)
    const res = await adminCall("get_sessions", { search: search || undefined, status: statusFilter })
    setSessions(res.sessions || [])
    setLoading(false)
  }, [adminCall, search, statusFilter])

  React.useEffect(() => { fetchSessions() }, [fetchSessions])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by booking ID..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Booking ID</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Mentee</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Service</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Scheduled</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Payment</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.id.slice(0, 8)}</td>
                  <td className="px-4 py-3 text-foreground">{s.mentee?.full_name || "—"}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{s.services?.title || "—"}</td>
                  <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                    {s.scheduled_at ? format(new Date(s.scheduled_at), "MMM d, h:mm a") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE[s.status] || "outline"}>{s.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs">{s.payment_status}</Badge>
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No sessions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
