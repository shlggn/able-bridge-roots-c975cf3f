import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { format } from "date-fns"
import { toast } from "sonner"
import { CheckCircle, AlertTriangle, ExternalLink, CreditCard, Banknote, Download } from "lucide-react"

interface Transaction {
  id: string
  booking_id: string
  amount_usd: number
  platform_fee_usd: number
  mentor_payout_usd: number
  status: string
  payout_status: string
  mentor_payout_released_at: string | null
  created_at: string
  booking?: {
    scheduled_at: string | null
    mentee_id: string
    service?: { title: string }
  }
  mentee_name?: string
}

export default function MentorPayouts() {
  const { user } = useAuth()
  const [stripeConnected, setStripeConnected] = React.useState(false)
  const [payoutSchedule, setPayoutSchedule] = React.useState("weekly")
  const [transactions, setTransactions] = React.useState<Transaction[]>([])
  const [loading, setLoading] = React.useState(true)
  const [disconnectOpen, setDisconnectOpen] = React.useState(false)

  React.useEffect(() => {
    if (!user) return
    async function load() {
      // Fetch mentor profile
      const { data: mp } = await supabase
        .from("mentor_profiles")
        .select("stripe_account_id, stripe_onboarding_complete, payout_schedule")
        .eq("user_id", user.id)
        .single()

      if (mp) {
        setStripeConnected(mp.stripe_onboarding_complete || false)
        setPayoutSchedule(mp.payout_schedule || "weekly")
      }

      // Fetch transactions for this mentor
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, scheduled_at, mentee_id, service_id")
        .eq("mentor_id", user.id)

      if (bookings && bookings.length > 0) {
        const bookingIds = bookings.map(b => b.id)
        const { data: txs } = await supabase
          .from("transactions")
          .select("*")
          .in("booking_id", bookingIds)
          .order("created_at", { ascending: false })

        if (txs) {
          // Enrich with booking data
          const enriched = await Promise.all(txs.map(async (tx) => {
            const booking = bookings.find(b => b.id === tx.booking_id)
            let menteeName = "Mentee"
            let serviceTitle = "Session"

            if (booking) {
              const { data: mentee } = await supabase
                .from("profiles")
                .select("full_name")
                .eq("id", booking.mentee_id)
                .single()
              menteeName = mentee?.full_name?.split(" ")[0] || "Mentee"

              const { data: svc } = await supabase
                .from("services")
                .select("title")
                .eq("id", booking.service_id)
                .single()
              serviceTitle = svc?.title || "Session"
            }

            return {
              ...tx,
              booking: { scheduled_at: booking?.scheduled_at, mentee_id: booking?.mentee_id, service: { title: serviceTitle } },
              mentee_name: menteeName,
            } as Transaction
          }))
          setTransactions(enriched)
        }
      }
      setLoading(false)
    }
    load()
  }, [user])

  const handleConnectStripe = async () => {
    // STUBBED: Simulate Stripe Connect OAuth
    toast.success("Stripe Connected! (Demo mode)")
    await supabase
      .from("mentor_profiles")
      .update({
        stripe_account_id: `acct_stub_${crypto.randomUUID().slice(0, 8)}`,
        stripe_onboarding_complete: true,
      })
      .eq("user_id", user!.id)
    setStripeConnected(true)
  }

  const handleDisconnect = async () => {
    await supabase
      .from("mentor_profiles")
      .update({
        stripe_account_id: null,
        stripe_onboarding_complete: false,
      })
      .eq("user_id", user!.id)
    setStripeConnected(false)
    setDisconnectOpen(false)
    toast.success("Stripe disconnected")
  }

  const handleScheduleChange = async (value: string) => {
    setPayoutSchedule(value)
    await supabase
      .from("mentor_profiles")
      .update({ payout_schedule: value })
      .eq("user_id", user!.id)
    toast.success("Payout schedule updated")
  }

  const exportCSV = () => {
    const headers = ["Date Paid", "Session Date", "Mentee", "Service", "Gross", "Fee (10%)", "Net Payout", "Status"]
    const rows = transactions.map(tx => [
      tx.mentor_payout_released_at ? format(new Date(tx.mentor_payout_released_at), "yyyy-MM-dd") : "-",
      tx.booking?.scheduled_at ? format(new Date(tx.booking.scheduled_at), "yyyy-MM-dd") : "-",
      tx.mentee_name || "Mentee",
      tx.booking?.service?.title || "Session",
      `$${Number(tx.amount_usd).toFixed(2)}`,
      `$${Number(tx.platform_fee_usd).toFixed(2)}`,
      `$${Number(tx.mentor_payout_usd).toFixed(2)}`,
      tx.payout_status,
    ])
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `ablebridge-payouts-${format(new Date(), "yyyy-MM-dd")}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const PAYOUT_STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
    pending: { label: "Pending", variant: "secondary" },
    processing: { label: "Processing", variant: "outline" },
    paid: { label: "Paid", variant: "default" },
    failed: { label: "Failed", variant: "destructive" },
  }

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-foreground mb-6">Payouts</h1>

        {!stripeConnected ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Banknote className="h-5 w-5" />
                Get paid for your mentorship
              </CardTitle>
              <CardDescription>
                Connect your bank account via Stripe to enable paid services.
                AbleBridge uses Stripe to securely process payments and send you payouts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Button onClick={handleConnectStripe} className="gap-2">
                <CreditCard className="h-4 w-4" />
                Connect Stripe
              </Button>

              <div className="space-y-3 text-sm">
                <details className="group">
                  <summary className="cursor-pointer font-medium text-foreground hover:text-primary">
                    Is it free to connect?
                  </summary>
                  <p className="mt-1 text-muted-foreground pl-4">Yes, Stripe Express is free to use.</p>
                </details>
                <details className="group">
                  <summary className="cursor-pointer font-medium text-foreground hover:text-primary">
                    When will I get paid?
                  </summary>
                  <p className="mt-1 text-muted-foreground pl-4">24 hours after each session is completed.</p>
                </details>
                <details className="group">
                  <summary className="cursor-pointer font-medium text-foreground hover:text-primary">
                    What fees does AbleBridge take?
                  </summary>
                  <p className="mt-1 text-muted-foreground pl-4">10% of each paid booking.</p>
                </details>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Connected status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  Stripe Connected
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex-1">
                    <label className="text-sm font-medium text-foreground">Payout schedule</label>
                    <Select value={payoutSchedule} onValueChange={handleScheduleChange}>
                      <SelectTrigger className="mt-1 w-full sm:w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly (Monday)</SelectItem>
                        <SelectItem value="monthly">Monthly (1st)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" asChild>
                      <a href="https://dashboard.stripe.com" target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-1.5" />
                        Stripe Dashboard
                      </a>
                    </Button>
                    <Button variant="ghost" className="text-destructive" onClick={() => setDisconnectOpen(true)}>
                      Disconnect
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Payout history */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Payout History</CardTitle>
                {transactions.length > 0 && (
                  <Button variant="outline" size="sm" onClick={exportCSV}>
                    <Download className="h-4 w-4 mr-1.5" />
                    Export CSV
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map(i => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}
                  </div>
                ) : transactions.length === 0 ? (
                  <p className="text-muted-foreground text-sm py-8 text-center">No transactions yet</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date Paid</TableHead>
                          <TableHead>Session</TableHead>
                          <TableHead>Mentee</TableHead>
                          <TableHead>Service</TableHead>
                          <TableHead className="text-right">Gross</TableHead>
                          <TableHead className="text-right">Fee</TableHead>
                          <TableHead className="text-right">Net</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {transactions.map(tx => {
                          const badge = PAYOUT_STATUS_BADGE[tx.payout_status] || PAYOUT_STATUS_BADGE.pending
                          return (
                            <TableRow key={tx.id}>
                              <TableCell className="text-sm">
                                {tx.mentor_payout_released_at
                                  ? format(new Date(tx.mentor_payout_released_at), "MMM d, yyyy")
                                  : "-"}
                              </TableCell>
                              <TableCell className="text-sm">
                                {tx.booking?.scheduled_at
                                  ? format(new Date(tx.booking.scheduled_at), "MMM d")
                                  : "-"}
                              </TableCell>
                              <TableCell className="text-sm">{tx.mentee_name}</TableCell>
                              <TableCell className="text-sm truncate max-w-[120px]">{tx.booking?.service?.title}</TableCell>
                              <TableCell className="text-right font-medium">${Number(tx.amount_usd).toFixed(2)}</TableCell>
                              <TableCell className="text-right text-muted-foreground">${Number(tx.platform_fee_usd).toFixed(2)}</TableCell>
                              <TableCell className="text-right font-medium text-success">${Number(tx.mentor_payout_usd).toFixed(2)}</TableCell>
                              <TableCell><Badge variant={badge.variant}>{badge.label}</Badge></TableCell>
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
        )}
      </div>

      {/* Disconnect confirmation */}
      <Dialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Disconnect Stripe?
            </DialogTitle>
            <DialogDescription>
              This will disable all your paid services. Mentees will no longer be able to book paid sessions with you.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisconnectOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDisconnect}>Disconnect</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageLayout>
  )
}
