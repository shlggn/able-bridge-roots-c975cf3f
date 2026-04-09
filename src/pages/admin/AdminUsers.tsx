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
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { format } from "date-fns"
import { Search, Calendar, CreditCard, Star, Target, MessageSquare } from "lucide-react"

interface UserRow {
  id: string
  full_name: string | null
  avatar_url: string | null
  role: string
  status?: string
  created_at: string
  last_active_at?: string | null
  disability_types?: string[] | null
  onboarding_complete?: boolean | null
  experience_level?: string | null
  expertise_areas?: string[] | null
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
  const [userDetail, setUserDetail] = React.useState<any | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)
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

  const openDetail = async (user: UserRow) => {
    setSelected(user)
    setDetailLoading(true)
    const res = await adminCall("get_user_detail", { user_id: user.id })
    setUserDetail(res)
    setDetailLoading(false)
  }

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
      user_id: user.id, user_name: user.full_name, status, reason: actionReason, suspended_until: suspendedUntil,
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
          <Input placeholder="Search by name or user ID..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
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
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Onboarding</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        {user.avatar_url ? <AvatarImage src={user.avatar_url} alt="" /> : null}
                        <AvatarFallback className="text-xs">{(user.full_name || "U").charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{user.full_name || "—"}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{user.id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{user.role}</Badge></td>
                  <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{format(new Date(user.created_at), "MMM d, yyyy")}</td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <Badge variant={user.onboarding_complete ? "default" : "outline"} className="text-xs">
                      {user.onboarding_complete ? "Complete" : "Incomplete"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_COLORS[user.status || "active"] || "outline"} className="text-xs">{user.status || "active"}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center gap-1 justify-end">
                      <Button variant="ghost" size="sm" onClick={() => openDetail(user)}>Inspect</Button>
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
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail drawer */}
      <Sheet open={!!selected} onOpenChange={() => { setSelected(null); setUserDetail(null) }}>
        <SheetContent className="w-[520px] max-w-full overflow-y-auto">
          <SheetHeader>
            <SheetTitle>User Inspector</SheetTitle>
          </SheetHeader>
          {selected && (
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  {selected.avatar_url ? <AvatarImage src={selected.avatar_url} alt="" /> : null}
                  <AvatarFallback>{(selected.full_name || "U").charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold text-foreground">{selected.full_name || "—"}</p>
                  <p className="text-xs text-muted-foreground font-mono">{selected.id}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Role:</span> <Badge variant="outline">{selected.role}</Badge></div>
                <div><span className="text-muted-foreground">Status:</span> <Badge variant={STATUS_COLORS[selected.status || "active"]}>{selected.status || "active"}</Badge></div>
                <div><span className="text-muted-foreground">Joined:</span> {format(new Date(selected.created_at), "MMM d, yyyy")}</div>
                <div><span className="text-muted-foreground">Onboarding:</span> {selected.onboarding_complete ? "✓ Complete" : "Incomplete"}</div>
              </div>

              {selected.disability_types && selected.disability_types.length > 0 && (
                <div className="rounded-lg bg-[hsl(var(--color-warning))]/10 border border-[hsl(var(--color-warning))]/30 p-3">
                  <p className="text-xs font-medium text-[hsl(var(--color-warning))]">⚠ Private data — handle with care</p>
                  <p className="text-sm text-foreground mt-1">{selected.disability_types.join(", ")}</p>
                </div>
              )}

              <Separator />

              {detailLoading ? (
                <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
              ) : userDetail ? (
                <Tabs defaultValue="bookings" className="space-y-3">
                  <TabsList className="w-full">
                    <TabsTrigger value="bookings" className="flex-1"><Calendar className="h-3.5 w-3.5 mr-1" /> Bookings ({userDetail.bookings?.length || 0})</TabsTrigger>
                    <TabsTrigger value="reviews" className="flex-1"><Star className="h-3.5 w-3.5 mr-1" /> Reviews</TabsTrigger>
                    <TabsTrigger value="activity" className="flex-1"><Target className="h-3.5 w-3.5 mr-1" /> Activity</TabsTrigger>
                  </TabsList>

                  <TabsContent value="bookings" className="space-y-2 max-h-[400px] overflow-y-auto">
                    {(userDetail.bookings || []).length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No bookings</p>
                    ) : (userDetail.bookings || []).map((b: any) => (
                      <div key={b.id} className="rounded-lg border border-border p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-muted-foreground">{b.id.slice(0, 8)}</span>
                          <Badge variant="outline">{b.status}</Badge>
                        </div>
                        <p className="text-muted-foreground">
                          {b.scheduled_at ? format(new Date(b.scheduled_at), "MMM d, yyyy h:mm a") : "Not scheduled"}
                        </p>
                        {b.cancellation_reason && <p className="text-destructive">Cancelled: {b.cancellation_reason}</p>}
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="reviews" className="space-y-2 max-h-[400px] overflow-y-auto">
                    {(userDetail.reviews_given || []).length > 0 && (
                      <>
                        <p className="text-xs font-semibold text-muted-foreground uppercase">Given</p>
                        {userDetail.reviews_given.map((r: any) => (
                          <div key={r.id} className="rounded-lg border border-border p-3 text-xs">
                            <p>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} {r.is_flagged ? "🚩" : ""}</p>
                            {r.review_text && <p className="text-foreground mt-1">{r.review_text}</p>}
                          </div>
                        ))}
                      </>
                    )}
                    {(userDetail.reviews_received || []).length > 0 && (
                      <>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mt-2">Received</p>
                        {userDetail.reviews_received.map((r: any) => (
                          <div key={r.id} className="rounded-lg border border-border p-3 text-xs">
                            <p>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} {r.is_flagged ? "🚩" : ""}</p>
                            {r.review_text && <p className="text-foreground mt-1">{r.review_text}</p>}
                          </div>
                        ))}
                      </>
                    )}
                    {(userDetail.reviews_given || []).length === 0 && (userDetail.reviews_received || []).length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">No reviews</p>
                    )}
                  </TabsContent>

                  <TabsContent value="activity" className="space-y-3 max-h-[400px] overflow-y-auto">
                    {/* Goals */}
                    {(userDetail.goals || []).length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Goals</p>
                        {userDetail.goals.map((g: any) => (
                          <div key={g.id} className="rounded-lg border border-border p-2 text-xs mb-1">
                            <span className="text-foreground">{g.title}</span> — <Badge variant="outline" className="text-[10px]">{g.status}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Conversations */}
                    {(userDetail.conversations || []).length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1 flex items-center gap-1"><MessageSquare className="h-3 w-3" /> Conversations ({userDetail.conversations.length})</p>
                        {userDetail.conversations.map((c: any) => (
                          <div key={c.id} className="rounded-lg border border-border p-2 text-xs mb-1">
                            <span className="font-mono text-muted-foreground">{c.id.slice(0, 8)}</span>
                            <span className="text-muted-foreground ml-2">{format(new Date(c.created_at), "MMM d, yyyy")}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Transactions */}
                    {(userDetail.transactions || []).length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1 flex items-center gap-1"><CreditCard className="h-3 w-3" /> Transactions</p>
                        {userDetail.transactions.map((t: any) => (
                          <div key={t.id} className="rounded-lg border border-border p-2 text-xs mb-1 flex justify-between">
                            <span className="text-foreground">${Number(t.amount_usd || 0).toFixed(2)}</span>
                            <Badge variant="outline" className="text-[10px]">{t.status}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Mentor profile */}
                    {userDetail.mentor_profile && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Mentor Profile</p>
                        <div className="rounded-lg border border-border p-3 text-xs space-y-1">
                          <p><span className="text-muted-foreground">Username:</span> {userDetail.mentor_profile.username}</p>
                          <p><span className="text-muted-foreground">Verified:</span> {userDetail.mentor_profile.verified ? "✓" : "✗"}</p>
                          <p><span className="text-muted-foreground">Sessions:</span> {userDetail.mentor_profile.total_sessions}</p>
                          <p><span className="text-muted-foreground">Rating:</span> {userDetail.mentor_profile.average_rating?.toFixed(1) || "—"} ({userDetail.mentor_profile.review_count || 0})</p>
                          <p><span className="text-muted-foreground">Stripe:</span> {userDetail.mentor_profile.stripe_onboarding_complete ? "Connected" : "Not connected"}</p>
                          <p><span className="text-muted-foreground">Completeness:</span> {userDetail.mentor_profile.completeness_score}%</p>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              ) : null}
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
            <Textarea value={actionReason} onChange={e => setActionReason(e.target.value)} placeholder="Reason (required for ban)" />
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
