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
import { Flag, Eye, EyeOff, Star } from "lucide-react"

export default function AdminReviews() {
  const { adminCall } = useAdmin()
  const [reviews, setReviews] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [tab, setTab] = React.useState("all")
  const [actionModal, setActionModal] = React.useState<{ review: any; action: "hide" | "restore" } | null>(null)
  const [reason, setReason] = React.useState("")

  const fetchReviews = React.useCallback(async () => {
    setLoading(true)
    const params: any = {}
    if (tab === "flagged") params.flagged_only = true
    if (tab === "hidden") params.hidden_only = true
    const res = await adminCall("get_reviews", params)
    setReviews(res.reviews || [])
    setLoading(false)
  }, [adminCall, tab])

  React.useEffect(() => { fetchReviews() }, [fetchReviews])

  const handleAction = async () => {
    if (!actionModal) return
    await adminCall("update_review_visibility", {
      review_id: actionModal.review.id,
      is_visible: actionModal.action === "restore",
      is_flagged: actionModal.action === "hide" ? false : undefined,
      reason,
    })
    toast.success(actionModal.action === "hide" ? "Review hidden" : "Review restored")
    setActionModal(null)
    setReason("")
    fetchReviews()
  }

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">All Reviews</TabsTrigger>
          <TabsTrigger value="flagged">Flagged</TabsTrigger>
          <TabsTrigger value="hidden">Hidden</TabsTrigger>
        </TabsList>
      </Tabs>

      {reviews.length === 0 ? (
        <div className="text-center py-12">
          <Star className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No reviews found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map(r => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-foreground">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  {r.is_flagged && <Badge variant="destructive" className="text-xs"><Flag className="h-3 w-3 mr-1" /> Flagged</Badge>}
                  {!r.is_visible && <Badge variant="secondary" className="text-xs"><EyeOff className="h-3 w-3 mr-1" /> Hidden</Badge>}
                </div>
                <span className="text-xs text-muted-foreground">{format(new Date(r.created_at), "MMM d, yyyy")}</span>
              </div>

              <div className="text-xs text-muted-foreground">
                <span>Mentee: <span className="text-foreground">{r.mentee_name}</span></span>
                <span className="mx-2">→</span>
                <span>Mentor: <span className="text-foreground">{r.mentor_name}</span></span>
              </div>

              {r.review_text && <p className="text-sm text-foreground bg-muted rounded-lg p-2">{r.review_text}</p>}

              {r.flag_reason && (
                <p className="text-xs text-destructive bg-destructive/10 rounded-lg p-2">Flag reason: {r.flag_reason}</p>
              )}

              {r.mentor_reply && (
                <div className="text-xs text-muted-foreground bg-muted rounded-lg p-2">
                  <strong>Mentor reply:</strong> {r.mentor_reply}
                </div>
              )}

              {r.quick_tags && r.quick_tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {r.quick_tags.map((t: string) => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                {r.is_visible ? (
                  <Button size="sm" variant="outline" onClick={() => setActionModal({ review: r, action: "hide" })}>
                    <EyeOff className="h-3.5 w-3.5 mr-1" /> Hide
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setActionModal({ review: r, action: "restore" })}>
                    <Eye className="h-3.5 w-3.5 mr-1" /> Restore
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!actionModal} onOpenChange={() => setActionModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionModal?.action === "hide" ? "Hide Review" : "Restore Review"}</DialogTitle>
          </DialogHeader>
          <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for action..." />
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionModal(null)}>Cancel</Button>
            <Button variant={actionModal?.action === "hide" ? "destructive" : "default"} onClick={handleAction}>
              {actionModal?.action === "hide" ? "Hide Review" : "Restore Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
