import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { format } from "date-fns"
import { CheckCircle2, XCircle } from "lucide-react"

export default function AdminTransactions() {
  const { adminCall } = useAdmin()
  const [transactions, setTransactions] = React.useState<any[]>([])
  const [refunds, setRefunds] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refundModal, setRefundModal] = React.useState<any | null>(null)
  const [refundAction, setRefundAction] = React.useState<"approved" | "denied">("approved")
  const [refundNotes, setRefundNotes] = React.useState("")

  React.useEffect(() => {
    async function load() {
      const [txRes, rfRes] = await Promise.all([
        adminCall("get_transactions"),
        adminCall("get_refund_requests"),
      ])
      setTransactions(txRes.transactions || [])
      setRefunds(rfRes.refunds || [])
      setLoading(false)
    }
    load()
  }, [adminCall])

  const handleRefund = async () => {
    if (!refundModal) return
    await adminCall("update_refund", { refund_id: refundModal.id, status: refundAction, notes: refundNotes })
    toast.success(`Refund ${refundAction}`)
    setRefundModal(null)
    setRefundNotes("")
    const res = await adminCall("get_refund_requests")
    setRefunds(res.refunds || [])
  }

  const totalGMV = transactions.reduce((s, t) => s + (Number(t.amount_usd) || 0), 0)
  const totalFees = transactions.reduce((s, t) => s + (Number(t.platform_fee_usd) || 0), 0)
  const totalPayouts = transactions.reduce((s, t) => s + (Number(t.mentor_payout_usd) || 0), 0)

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>

  return (
    <Tabs defaultValue="transactions" className="space-y-4">
      <TabsList>
        <TabsTrigger value="transactions">All Transactions</TabsTrigger>
        <TabsTrigger value="refunds">
          Refund Requests ({refunds.filter(r => r.status === "pending").length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="transactions">
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Mentee</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Mentor</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Gross</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Fee</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Payout</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden xl:table-cell">Stripe PI</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{format(new Date(t.created_at), "MMM d, yyyy")}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-foreground">{t.mentee_name || "—"}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-foreground">{t.mentor_name || "—"}</td>
                  <td className="px-4 py-3 font-medium text-foreground">${Number(t.amount_usd || 0).toFixed(2)}</td>
                  <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">${Number(t.platform_fee_usd || 0).toFixed(2)}</td>
                  <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">${Number(t.mentor_payout_usd || 0).toFixed(2)}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{t.status}</Badge></td>
                  <td className="px-4 py-3 hidden xl:table-cell font-mono text-[10px] text-muted-foreground truncate max-w-[150px]">
                    {t.stripe_payment_intent_id || "—"}
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">No transactions</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr className="bg-muted/50 font-medium">
                <td className="px-4 py-3 text-foreground">Total</td>
                <td className="px-4 py-3 hidden md:table-cell"></td>
                <td className="px-4 py-3 hidden md:table-cell"></td>
                <td className="px-4 py-3 text-foreground">${totalGMV.toFixed(2)}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-foreground">${totalFees.toFixed(2)}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-foreground">${totalPayouts.toFixed(2)}</td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </TabsContent>

      <TabsContent value="refunds">
        <div className="space-y-3">
          {refunds.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">No refund requests</p>
          ) : refunds.map(r => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{r.profiles?.full_name || "Mentee"}</p>
                <p className="text-xs text-muted-foreground">{r.reason} — {format(new Date(r.created_at), "MMM d, yyyy")}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={r.status === "pending" ? "secondary" : r.status === "approved" ? "default" : "destructive"}>{r.status}</Badge>
                {r.status === "pending" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => { setRefundModal(r); setRefundAction("approved") }}>
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setRefundModal(r); setRefundAction("denied") }}>
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Deny
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </TabsContent>

      <Dialog open={!!refundModal} onOpenChange={() => setRefundModal(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{refundAction === "approved" ? "Approve" : "Deny"} Refund</DialogTitle></DialogHeader>
          <Textarea value={refundNotes} onChange={e => setRefundNotes(e.target.value)} placeholder="Notes (required for denial)" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundModal(null)}>Cancel</Button>
            <Button variant={refundAction === "approved" ? "default" : "destructive"} onClick={handleRefund} disabled={refundAction === "denied" && !refundNotes.trim()}>
              {refundAction === "approved" ? "Approve Refund" : "Deny Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Tabs>
  )
}
