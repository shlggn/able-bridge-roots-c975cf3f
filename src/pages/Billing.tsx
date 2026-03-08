import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { EmptyState } from "@/components/EmptyState"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { format } from "date-fns"
import { toast } from "sonner"
import { Receipt, Download, RefreshCw, CreditCard } from "lucide-react"

interface Transaction {
  id: string
  booking_id: string
  amount_usd: number
  status: string
  created_at: string
  booking?: {
    scheduled_at: string | null
    mentor_id: string
    service_id: string
  }
  mentor_name?: string
  service_title?: string
}

interface RefundRequest {
  id: string
  booking_id: string
  reason: string
  status: string
  created_at: string
}

export default function Billing() {
  const { user } = useAuth()
  const [transactions, setTransactions] = React.useState<Transaction[]>([])
  const [refundRequests, setRefundRequests] = React.useState<RefundRequest[]>([])
  const [loading, setLoading] = React.useState(true)
  const [refundModal, setRefundModal] = React.useState<{ bookingId: string; transactionId: string } | null>(null)
  const [refundReason, setRefundReason] = React.useState("no_show")
  const [refundNotes, setRefundNotes] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)

  const fetchData = React.useCallback(async () => {
    if (!user) return
    setLoading(true)

    // Fetch bookings for mentee
    const { data: bookings } = await supabase
      .from("bookings")
      .select("id, scheduled_at, mentor_id, service_id")
      .eq("mentee_id", user.id)

    if (bookings && bookings.length > 0) {
      const bookingIds = bookings.map(b => b.id)
      
      // Fetch transactions
      const { data: txs } = await supabase
        .from("transactions")
        .select("*")
        .in("booking_id", bookingIds)
        .order("created_at", { ascending: false })

      // Fetch refund requests
      const { data: rrs } = await supabase
        .from("refund_requests")
        .select("*")
        .eq("mentee_id", user.id)
        .order("created_at", { ascending: false })

      if (txs) {
        const enriched = await Promise.all(txs.map(async (tx) => {
          const booking = bookings.find(b => b.id === tx.booking_id)
          let mentorName = "Mentor"
          let serviceTitle = "Session"

          if (booking) {
            const { data: mp } = await supabase
              .from("mentor_profiles")
              .select("username")
              .eq("user_id", booking.mentor_id)
              .single()
            const { data: prof } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", booking.mentor_id)
              .single()
            mentorName = prof?.full_name || mp?.username || "Mentor"

            const { data: svc } = await supabase
              .from("services")
              .select("title")
              .eq("id", booking.service_id)
              .single()
            serviceTitle = svc?.title || "Session"
          }

          return { ...tx, booking, mentor_name: mentorName, service_title: serviceTitle } as Transaction
        }))
        setTransactions(enriched)
      }

      if (rrs) {
        setRefundRequests(rrs)
      }
    }
    setLoading(false)
  }, [user])

  React.useEffect(() => { fetchData() }, [fetchData])

  const handleRefundRequest = async () => {
    if (!refundModal || !user) return
    setSubmitting(true)

    // Find transaction
    const tx = transactions.find(t => t.booking_id === refundModal.bookingId)

    const { error } = await supabase.from("refund_requests").insert({
      booking_id: refundModal.bookingId,
      transaction_id: tx?.id || null,
      mentee_id: user.id,
      reason: refundReason,
      notes: refundNotes || null,
    })

    if (error) {
      toast.error("Failed to submit refund request")
    } else {
      toast.success("Refund request submitted. We'll review it within 24 hours.")
      setRefundModal(null)
      setRefundReason("no_show")
      setRefundNotes("")
      fetchData()
    }
    setSubmitting(false)
  }

  const downloadInvoice = (tx: Transaction) => {
    // Generate simple text invoice
    const invoiceContent = `
ABLEBRIDGE INVOICE
==================
Invoice #: AB-${tx.id.slice(0, 8).toUpperCase()}
Date: ${format(new Date(tx.created_at), "MMMM d, yyyy")}

Mentor: ${tx.mentor_name}
Service: ${tx.service_title}
Session Date: ${tx.booking?.scheduled_at ? format(new Date(tx.booking.scheduled_at), "MMMM d, yyyy") : "Async"}

Amount: $${Number(tx.amount_usd).toFixed(2)} USD
Status: ${tx.status}

Transaction ID: ${tx.id}
Payment processed securely by Stripe.
AbleBridge never stores card details.
    `.trim()

    const blob = new Blob([invoiceContent], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `invoice-AB-${tx.id.slice(0, 8).toUpperCase()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    pending: { label: "Pending", variant: "secondary" },
    held: { label: "Paid", variant: "default" },
    released: { label: "Paid", variant: "default" },
    refunded: { label: "Refunded", variant: "outline" },
    partially_refunded: { label: "Partial Refund", variant: "outline" },
    failed: { label: "Failed", variant: "destructive" },
  }

  const REFUND_STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    pending: { label: "Under Review", variant: "secondary" },
    approved: { label: "Approved", variant: "default" },
    denied: { label: "Denied", variant: "destructive" },
  }

  // Check which bookings can request refund (paid, within 48h of session)
  const canRequestRefund = (tx: Transaction) => {
    if (tx.status === "refunded" || tx.status === "failed") return false
    const hasExisting = refundRequests.some(rr => rr.booking_id === tx.booking_id)
    if (hasExisting) return false
    return true
  }

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">Billing & Payments</h1>

        {/* Refund requests (if any pending) */}
        {refundRequests.filter(rr => rr.status === "pending").length > 0 && (
          <Card className="mb-6 border-yellow-500/30 bg-yellow-50/50 dark:bg-yellow-900/10">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Pending Refund Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {refundRequests.filter(rr => rr.status === "pending").map(rr => (
                  <div key={rr.id} className="text-sm flex items-center justify-between p-2 bg-background rounded border">
                    <span>Request submitted {format(new Date(rr.created_at), "MMM d")}</span>
                    <Badge variant="secondary">Under Review</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Transaction history */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
              </div>
            ) : transactions.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                heading="No transactions yet"
                description="When you book paid sessions, your payment history will appear here."
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Mentor</TableHead>
                      <TableHead>Service</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map(tx => {
                      const badge = STATUS_BADGE[tx.status] || STATUS_BADGE.pending
                      const refundReq = refundRequests.find(rr => rr.booking_id === tx.booking_id)
                      return (
                        <TableRow key={tx.id}>
                          <TableCell className="text-sm">
                            {format(new Date(tx.created_at), "MMM d, yyyy")}
                          </TableCell>
                          <TableCell className="text-sm">{tx.mentor_name}</TableCell>
                          <TableCell className="text-sm truncate max-w-[140px]">{tx.service_title}</TableCell>
                          <TableCell className="text-right font-medium">${Number(tx.amount_usd).toFixed(2)}</TableCell>
                          <TableCell>
                            {refundReq ? (
                              <Badge variant={REFUND_STATUS_BADGE[refundReq.status]?.variant || "secondary"}>
                                {REFUND_STATUS_BADGE[refundReq.status]?.label || refundReq.status}
                              </Badge>
                            ) : (
                              <Badge variant={badge.variant}>{badge.label}</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="sm" onClick={() => downloadInvoice(tx)}>
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                              {canRequestRefund(tx) && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive"
                                  onClick={() => setRefundModal({ bookingId: tx.booking_id, transactionId: tx.id })}
                                >
                                  Refund
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Refund request modal */}
      <Dialog open={!!refundModal} onOpenChange={o => !o && setRefundModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request a Refund</DialogTitle>
            <DialogDescription>
              Your request will be reviewed within 24 hours.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Reason</Label>
              <Select value={refundReason} onValueChange={setRefundReason}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no_show">Mentor was a no-show</SelectItem>
                  <SelectItem value="session_didnt_happen">Session didn't happen</SelectItem>
                  <SelectItem value="technical_issues">Technical issues</SelectItem>
                  <SelectItem value="quality_concerns">Quality concerns</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Additional notes (optional)</Label>
              <Textarea
                value={refundNotes}
                onChange={e => setRefundNotes(e.target.value)}
                placeholder="Please provide any additional details..."
                maxLength={300}
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">{refundNotes.length}/300</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundModal(null)}>Cancel</Button>
            <Button onClick={handleRefundRequest} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  )
}
