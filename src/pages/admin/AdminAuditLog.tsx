import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { format } from "date-fns"
import { Search, ClipboardList } from "lucide-react"

export default function AdminAuditLog() {
  const { adminCall } = useAdmin()
  const [logs, setLogs] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")
  const [actionFilter, setActionFilter] = React.useState("")

  React.useEffect(() => {
    async function load() {
      const res = await adminCall("get_audit_logs", { search: search || undefined, action_type: actionFilter || undefined })
      setLogs(res.logs || [])
      setLoading(false)
    }
    load()
  }, [adminCall, search, actionFilter])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by target or details..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={actionFilter || "all"} onValueChange={v => setActionFilter(v === "all" ? "" : v)}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="All Actions" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="user_suspended">User Suspended</SelectItem>
            <SelectItem value="user_banned">User Banned</SelectItem>
            <SelectItem value="user_active">User Restored</SelectItem>
            <SelectItem value="mentor_verified">Mentor Verified</SelectItem>
            <SelectItem value="mentor_unverified">Mentor Unverified</SelectItem>
            <SelectItem value="refund_approved">Refund Approved</SelectItem>
            <SelectItem value="refund_denied">Refund Denied</SelectItem>
            <SelectItem value="setting_updated">Setting Updated</SelectItem>
            <SelectItem value="report_dismissed">Report Dismissed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12">
          <ClipboardList className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No audit logs found</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Timestamp</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Action</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Target</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.created_at), "MMM d, h:mm a")}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded text-foreground">
                      {log.action_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                    {log.target_name || log.target_id?.slice(0, 8) || "—"}
                    {log.target_type && <span className="text-[10px] ml-1">({log.target_type})</span>}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground text-xs truncate max-w-[300px]">
                    {log.details || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
