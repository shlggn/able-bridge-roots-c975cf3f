import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { format } from "date-fns"
import { Search, Download } from "lucide-react"

interface UserRow {
  id: string
  full_name: string | null
  avatar_url: string | null
  role: string
  status?: string
  created_at: string
  last_active_at?: string | null
  disability_types?: string[] | null
}

const STATUS_COLORS: Record<string, "default" | "destructive" | "outline" | "secondary"> = {
  active: "default",
  suspended: "secondary",
  banned: "destructive",
}

export default function AdminUsers() {
  const { adminCall } = useAdmin()
  const [users, setUsers] = React.useState<UserRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [search, setSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [selected, setSelected] = React.useState<UserRow | null>(null)
  const [actionModal, setActionModal] = React.useState<{ type: string; user: UserRow } | null>(null)
  const [actionReason, setActionReason] = React.useState("")
  const [actionDuration, setActionDuration] = React.useState("indefinite")

  const fetchUsers = React.useCallback(async () => {
    setLoading(true)
    const res = await adminCall("get_users", { search: search || undefined, role: roleFilter, status: statusFilter })
    setUsers(res.users || [])
    setLoading(false)
  }, [adminCall, search, roleFilter, statusFilter])

  React.useEffect(() => { fetchUsers() }, [fetchUsers])

  const handleAction = async () => {
    if (!actionModal) return
    const { type, user } = actionModal
    let status = "active"
    if (type === "suspend") status = "suspended"
    if (type === "ban") status = "banned"

    let suspendedUntil: string | null = null
    if (type === "suspend" && actionDuration !== "indefinite") {
      const days = { "1d": 1, "3d": 3, "7d": 7, "30d": 30 }[actionDuration] || 0
      suspendedUntil = new Date(Date.now() + days * 86400000).toISOString()
    }

    await adminCall("update_user_status", {
      user_id: user.id,
      user_name: user.full_name,
      status,
      reason: actionReason,
      suspended_until: suspendedUntil,
    })
    toast.success(`User ${status === "active" ? "restored" : status}`)
    setActionModal(null)
    setActionReason("")
    fetchUsers()
  }

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or user ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Role" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="mentee">Mentee</SelectItem>
            <SelectItem value="mentor">Mentor</SelectItem>
            <SelectItem value="both">Both</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="banned">Banned</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">User</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Role</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Joined</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Avatar size="sm">
                        {user.avatar_url ? <AvatarImage src={user.avatar_url} alt="" /> : null}
                        <AvatarFallback>{(user.full_name || "U").charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{user.full_name || "—"}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{user.id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs">{user.role}</Badge>
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">
                    {format(new Date(user.created_at), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_COLORS[user.status || "active"] || "outline"} className="text-xs">
                      {user.status || "active"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center gap-1 justify-end">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(user)}>View</Button>
                      {(user.status || "active") === "active" && (
                        <Button variant="ghost" size="sm" onClick={() => setActionModal({ type: "suspend", user })}>Suspend</Button>
                      )}
                      {user.status === "suspended" && (
                        <Button variant="ghost" size="sm" onClick={() => setActionModal({ type: "restore", user })}>Restore</Button>
                      )}
                      {user.status !== "banned" && (
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setActionModal({ type: "ban", user })}>Ban</Button>
                      )}
                      {user.status === "banned" && (
                        <Button variant="ghost" size="sm" onClick={() => setActionModal({ type: "restore", user })}>Unban</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail drawer */}
      <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
        <SheetContent className="w-[480px] max-w-full overflow-y-auto">
          <SheetHeader>
            <SheetTitle>User Details</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar size="lg">
                  {selected.avatar_url ? <AvatarImage src={selected.avatar_url} alt="" /> : null}
                  <AvatarFallback>{(selected.full_name || "U").charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold text-foreground">{selected.full_name || "—"}</p>
                  <p className="text-xs text-muted-foreground">{selected.id}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Role:</span> <Badge variant="outline">{selected.role}</Badge></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge variant={STATUS_COLORS[selected.status || "active"]}>{selected.status || "active"}</Badge></div>
                <div><span className="text-muted-foreground">Joined:</span> {format(new Date(selected.created_at), "MMM d, yyyy")}</div>
              </div>
              {selected.disability_types && selected.disability_types.length > 0 && (
                <div className="rounded-lg bg-[hsl(var(--color-warning))]/10 border border-[hsl(var(--color-warning))]/30 p-3">
                  <p className="text-xs font-medium text-[hsl(var(--color-warning))]">⚠ Private data — handle with care</p>
                  <p className="text-sm text-foreground mt-1">{selected.disability_types.join(", ")}</p>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Action modal */}
      <Dialog open={!!actionModal} onOpenChange={() => setActionModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionModal?.type === "suspend" && "Suspend User"}
              {actionModal?.type === "ban" && "Ban User Permanently"}
              {actionModal?.type === "restore" && "Restore User"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {actionModal?.type === "restore"
              ? `Restore ${actionModal?.user.full_name}'s access?`
              : `This action will ${actionModal?.type} ${actionModal?.user.full_name}.`}
          </p>
          {actionModal?.type === "suspend" && (
            <Select value={actionDuration} onValueChange={setActionDuration}>
              <SelectTrigger><SelectValue placeholder="Duration" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1d">1 day</SelectItem>
                <SelectItem value="3d">3 days</SelectItem>
                <SelectItem value="7d">7 days</SelectItem>
                <SelectItem value="30d">30 days</SelectItem>
                <SelectItem value="indefinite">Indefinite</SelectItem>
              </SelectContent>
            </Select>
          )}
          {actionModal?.type !== "restore" && (
            <Textarea
              value={actionReason}
              onChange={e => setActionReason(e.target.value)}
              placeholder="Reason (required for ban)"
            />
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionModal(null)}>Cancel</Button>
            <Button
              variant={actionModal?.type === "restore" ? "default" : "destructive"}
              onClick={handleAction}
              disabled={actionModal?.type === "ban" && !actionReason.trim()}
            >
              {actionModal?.type === "suspend" && "Suspend"}
              {actionModal?.type === "ban" && "Ban Permanently"}
              {actionModal?.type === "restore" && "Restore Access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
