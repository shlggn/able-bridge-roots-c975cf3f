import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { format } from "date-fns"
import { CheckCircle2, XCircle, Star, Shield } from "lucide-react"

interface MentorRow {
  user_id: string
  username: string
  headline: string | null
  verified: boolean
  total_sessions: number
  average_rating: number | null
  review_count: number
  stripe_onboarding_complete: boolean
  created_at: string
  community_statement: string | null
  profiles?: { full_name: string | null; status: string | null }
}

export default function AdminMentors() {
  const { adminCall } = useAdmin()
  const [mentors, setMentors] = React.useState<MentorRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [rejectModal, setRejectModal] = React.useState<MentorRow | null>(null)
  const [rejectReason, setRejectReason] = React.useState("")

  const fetchMentors = React.useCallback(async () => {
    setLoading(true)
    const res = await adminCall("get_mentors")
    setMentors(res.mentors || [])
    setLoading(false)
  }, [adminCall])

  React.useEffect(() => { fetchMentors() }, [fetchMentors])

  const handleVerify = async (m: MentorRow, verified: boolean) => {
    await adminCall("verify_mentor", { mentor_id: m.user_id, mentor_name: m.profiles?.full_name || m.username, verified })
    toast.success(verified ? "Mentor verified!" : "Verification revoked")
    fetchMentors()
  }

  const handleReject = async () => {
    if (!rejectModal) return
    await adminCall("verify_mentor", { mentor_id: rejectModal.user_id, mentor_name: rejectModal.profiles?.full_name, verified: false })
    toast.success("Verification rejected")
    setRejectModal(null)
    setRejectReason("")
    fetchMentors()
  }

  const unverified = mentors.filter(m => !m.verified)
  const all = mentors

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>

  return (
    <Tabs defaultValue="all" className="space-y-4">
      <TabsList>
        <TabsTrigger value="all">All Mentors ({all.length})</TabsTrigger>
        <TabsTrigger value="queue">Verification Queue ({unverified.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="all">
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Mentor</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Verified</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Sessions</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Rating</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Stripe</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {all.map(m => (
                <tr key={m.user_id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-foreground">{m.profiles?.full_name || m.username}</p>
                      <p className="text-xs text-muted-foreground">{m.headline || "—"}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {m.verified ? (
                      <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" /> Verified</Badge>
                    ) : (
                      <Badge variant="outline">Unverified</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{m.total_sessions}</td>
                  <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">
                    {m.average_rating ? `${m.average_rating.toFixed(1)} (${m.review_count})` : "—"}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <Badge variant={m.stripe_onboarding_complete ? "default" : "outline"}>
                      {m.stripe_onboarding_complete ? "Connected" : "Not set up"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {m.verified ? (
                      <Button variant="ghost" size="sm" onClick={() => handleVerify(m, false)}>Revoke</Button>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => handleVerify(m, true)}>Grant Badge</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TabsContent>

      <TabsContent value="queue">
        {unverified.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle2 className="h-12 w-12 text-[hsl(var(--color-success))] mx-auto mb-3" />
            <p className="text-muted-foreground">No pending verification requests. ✓</p>
          </div>
        ) : (
          <div className="space-y-4">
            {unverified.map(m => (
              <div key={m.user_id} className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar size="lg">
                      <AvatarFallback>{(m.profiles?.full_name || m.username).charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-foreground">{m.profiles?.full_name || m.username}</p>
                      <p className="text-sm text-muted-foreground">{m.headline}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{format(new Date(m.created_at), "MMM d, yyyy")}</p>
                </div>
                {m.community_statement && (
                  <div className="rounded-lg bg-secondary p-3 flex items-start gap-2">
                    <Shield className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <p className="text-sm text-foreground">{m.community_statement}</p>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button variant="primary" size="sm" onClick={() => handleVerify(m, true)}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setRejectModal(m)}>
                    <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <Dialog open={!!rejectModal} onOpenChange={() => setRejectModal(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject Verification</DialogTitle></DialogHeader>
          <Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Reason for rejection (sent to mentor)" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={!rejectReason.trim()}>Reject</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Tabs>
  )
}
