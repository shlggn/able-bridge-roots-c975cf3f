import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { format } from "date-fns"
import { Search, ExternalLink, FileText, CreditCard, Star, MessageSquare } from "lucide-react"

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
  const [detail, setDetail] = React.useState<any | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)

  const fetchSessions = React.useCallback(async () => {
    setLoading(true)
    const res = await adminCall("get_sessions", { search: search || undefined, status: statusFilter })
    setSessions(res.sessions || [])
    setLoading(false)
  }, [adminCall, search, statusFilter])

  React.useEffect(() => { fetchSessions() }, [fetchSessions])

  const openDetail = async (bookingId: string) => {
    setDetailLoading(true)
    setDetail({})
    const res = await adminCall("get_booking_detail", { booking_id: bookingId })
    setDetail(res)
    setDetailLoading(false)
  }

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
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">ID</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Mentee</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Mentor</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Service</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Scheduled</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Payment</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.id.slice(0, 8)}</td>
                  <td className="px-4 py-3 text-foreground">{s.mentee?.full_name || "—"}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{s.mentor_profile?.username || "—"}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                    <span className="truncate max-w-[150px] block">{s.services?.title || "—"}</span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                    {s.scheduled_at ? format(new Date(s.scheduled_at), "MMM d, h:mm a") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE[s.status] || "outline"}>{s.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs">{s.payment_status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => openDetail(s.id)}>Details</Button>
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">No sessions found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Drawer */}
      <Sheet open={detail !== null} onOpenChange={() => setDetail(null)}>
        <SheetContent className="w-[520px] max-w-full overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Booking Details</SheetTitle>
          </SheetHeader>
          {detailLoading ? (
            <div className="mt-4 space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-10 rounded-lg" />)}</div>
          ) : detail?.booking ? (
            <div className="mt-4 space-y-4 text-sm">
              {/* Participants */}
              <div className="rounded-lg bg-muted p-3 space-y-1">
                <p><span className="text-muted-foreground">Booking ID:</span> <span className="font-mono text-xs text-foreground">{detail.booking.id}</span></p>
                <p><span className="text-muted-foreground">Mentee:</span> <span className="text-foreground font-medium">{detail.booking.mentee?.full_name || "—"}</span></p>
                <p><span className="text-muted-foreground">Mentor:</span> <span className="text-foreground font-medium">{detail.mentor_name}</span></p>
              </div>

              {/* Session info */}
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Status:</span> <Badge variant={STATUS_BADGE[detail.booking.status] || "outline"}>{detail.booking.status}</Badge></div>
                <div><span className="text-muted-foreground">Payment:</span> <Badge variant="outline">{detail.booking.payment_status}</Badge></div>
                <div><span className="text-muted-foreground">Service:</span> <span className="text-foreground">{detail.booking.services?.title || "—"}</span></div>
                <div><span className="text-muted-foreground">Type:</span> <span className="text-foreground">{detail.booking.services?.type || "—"}</span></div>
                <div><span className="text-muted-foreground">Duration:</span> <span className="text-foreground">{detail.booking.duration_minutes || detail.booking.services?.duration_minutes || "—"} min</span></div>
                <div><span className="text-muted-foreground">Format:</span> <span className="text-foreground">{detail.booking.services?.delivery_format || "—"}</span></div>
                <div><span className="text-muted-foreground">Scheduled:</span> <span className="text-foreground">{detail.booking.scheduled_at ? format(new Date(detail.booking.scheduled_at), "MMM d, yyyy h:mm a") : "—"}</span></div>
                <div><span className="text-muted-foreground">Created:</span> <span className="text-foreground">{format(new Date(detail.booking.created_at), "MMM d, yyyy")}</span></div>
              </div>

              {/* Price */}
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Price:</span> <span className="text-foreground">{detail.booking.services?.is_free ? "Free" : `$${detail.booking.services?.price_usd || 0}`}</span></div>
                {detail.booking.discount_amount_usd && (
                  <div><span className="text-muted-foreground">Discount:</span> <span className="text-foreground">-${detail.booking.discount_amount_usd}</span></div>
                )}
              </div>

              {/* Video link */}
              {detail.booking.video_room_url && (
                <div className="rounded-lg bg-muted p-3 flex items-center gap-2">
                  <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
                  <a href={detail.booking.video_room_url} target="_blank" rel="noopener" className="text-primary truncate text-xs">{detail.booking.video_room_url}</a>
                </div>
              )}

              {/* Cancellation */}
              {detail.booking.status === "cancelled" && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3 space-y-1">
                  <p className="text-xs font-medium text-destructive">Cancelled</p>
                  {detail.booking.cancelled_at && <p className="text-xs text-muted-foreground">At: {format(new Date(detail.booking.cancelled_at), "MMM d, yyyy h:mm a")}</p>}
                  {detail.booking.cancellation_reason && <p className="text-xs text-foreground">{detail.booking.cancellation_reason}</p>}
                </div>
              )}

              {/* Accessibility notes */}
              {detail.booking.mentee_accessibility_notes && (
                <div className="rounded-lg bg-[hsl(var(--color-warning))]/10 border border-[hsl(var(--color-warning))]/30 p-3">
                  <p className="text-xs font-medium text-[hsl(var(--color-warning))]">Accessibility Notes</p>
                  <p className="text-xs text-foreground mt-1">{detail.booking.mentee_accessibility_notes}</p>
                </div>
              )}

              <Separator />

              {/* Transaction */}
              {detail.transaction && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1"><CreditCard className="h-3.5 w-3.5" /> Transaction</p>
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-3">
                    <div><span className="text-muted-foreground">Amount:</span> <span className="text-foreground font-medium">${Number(detail.transaction.amount_usd || 0).toFixed(2)}</span></div>
                    <div><span className="text-muted-foreground">Fee:</span> <span className="text-foreground">${Number(detail.transaction.platform_fee_usd || 0).toFixed(2)}</span></div>
                    <div><span className="text-muted-foreground">Payout:</span> <span className="text-foreground">${Number(detail.transaction.mentor_payout_usd || 0).toFixed(2)}</span></div>
                    <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline">{detail.transaction.status}</Badge></div>
                    {detail.transaction.stripe_payment_intent_id && (
                      <div className="col-span-2"><span className="text-muted-foreground">Stripe PI:</span> <span className="font-mono text-xs text-foreground">{detail.transaction.stripe_payment_intent_id}</span></div>
                    )}
                    {detail.transaction.payout_status && (
                      <div><span className="text-muted-foreground">Payout Status:</span> <Badge variant="outline">{detail.transaction.payout_status}</Badge></div>
                    )}
                  </div>
                </div>
              )}

              {/* Session Notes */}
              {detail.notes && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> Session Notes</p>
                  <div className="rounded-lg bg-muted p-3">
                    {detail.notes.notes_content && typeof detail.notes.notes_content === "object" && (
                      <>
                        {(detail.notes.notes_content as any).shared && <p className="text-xs text-foreground mb-1"><strong>Shared:</strong> {(detail.notes.notes_content as any).shared}</p>}
                        {(detail.notes.notes_content as any).mentorOnly && <p className="text-xs text-muted-foreground"><strong>Mentor only:</strong> {(detail.notes.notes_content as any).mentorOnly}</p>}
                      </>
                    )}
                    {detail.notes.locked && <p className="text-[10px] text-muted-foreground mt-1">🔒 Locked</p>}
                  </div>
                </div>
              )}

              {/* Review */}
              {detail.review && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1"><Star className="h-3.5 w-3.5" /> Review</p>
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-foreground">{"★".repeat(detail.review.rating)}{"☆".repeat(5 - detail.review.rating)}</p>
                    {detail.review.review_text && <p className="text-xs text-foreground mt-1">{detail.review.review_text}</p>}
                    {detail.review.is_flagged && <Badge variant="destructive" className="mt-1 text-xs">Flagged</Badge>}
                  </div>
                </div>
              )}

              {/* Conversation */}
              {detail.conversation_id && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> Conversation</p>
                  <p className="font-mono text-xs text-muted-foreground">{detail.conversation_id}</p>
                </div>
              )}

              {/* Pre-booking answers */}
              {detail.booking.pre_booking_answers && Array.isArray(detail.booking.pre_booking_answers) && detail.booking.pre_booking_answers.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Pre-Booking Answers</p>
                  <div className="rounded-lg bg-muted p-3 space-y-1">
                    {detail.booking.pre_booking_answers.map((a: any, i: number) => (
                      <p key={i} className="text-xs text-foreground"><strong>{a.question}:</strong> {a.answer}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No data</p>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
