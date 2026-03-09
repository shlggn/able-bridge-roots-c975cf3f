import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { formatDistanceToNow } from "date-fns"
import { AlertTriangle, CheckCircle2, Ban, MessageSquare } from "lucide-react"

export default function AdminModeration() {
  const { adminCall } = useAdmin()
  const [reports, setReports] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const [resolveModal, setResolveModal] = React.useState<any | null>(null)
  const [resolution, setResolution] = React.useState("dismissed")
  const [resNotes, setResNotes] = React.useState("")

  React.useEffect(() => {
    async function load() {
      const res = await adminCall("get_reports")
      setReports(res.reports || [])
      setLoading(false)
    }
    load()
  }, [adminCall])

  const handleResolve = async () => {
    if (!resolveModal) return
    await adminCall("resolve_report", { report_id: resolveModal.id, resolution, notes: resNotes })
    toast.success("Report resolved")
    setResolveModal(null)
    setResNotes("")
    const res = await adminCall("get_reports")
    setReports(res.reports || [])
  }

  const open = reports.filter(r => r.status === "pending" || r.status === "open")
  const resolved = reports.filter(r => r.status === "resolved")

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>

  return (
    <Tabs defaultValue="open" className="space-y-4">
      <TabsList>
        <TabsTrigger value="open">Open ({open.length})</TabsTrigger>
        <TabsTrigger value="resolved">Resolved ({resolved.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="open">
        {open.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle2 className="h-12 w-12 text-[hsl(var(--color-success))] mx-auto mb-3" />
            <p className="text-muted-foreground">No open reports. All clear! ✓</p>
          </div>
        ) : (
          <div className="space-y-3">
            {open.map(r => (
              <div key={r.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[hsl(var(--color-warning))]" />
                    <span className="text-sm font-medium text-foreground">{r.reason}</span>
                    <Badge variant="outline" className="text-xs">{r.status}</Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  <span>Reporter: {r.reporter?.full_name || "Unknown"}</span>
                  {r.reported?.full_name && <span className="ml-3">Reported: {r.reported.full_name}</span>}
                </div>
                {r.notes && <p className="text-sm text-foreground bg-muted rounded-lg p-2">{r.notes}</p>}
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => { setResolveModal(r); setResolution("dismissed") }}>
                    Dismiss
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setResolveModal(r); setResolution("warned") }}>
                    Warn User
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setResolveModal(r); setResolution("content_removed") }}>
                    Remove Content
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => { setResolveModal(r); setResolution("user_suspended") }}>
                    Suspend
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="resolved">
        {resolved.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">No resolved reports yet</p>
        ) : (
          <div className="space-y-3">
            {resolved.map(r => (
              <div key={r.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">{r.reason}</p>
                    <p className="text-xs text-muted-foreground">Resolution: {r.resolution} — {r.resolution_notes}</p>
                  </div>
                  <Badge variant="secondary">Resolved</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <Dialog open={!!resolveModal} onOpenChange={() => setResolveModal(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Resolve Report</DialogTitle></DialogHeader>
          <Select value={resolution} onValueChange={setResolution}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="dismissed">Dismiss — no action</SelectItem>
              <SelectItem value="warned">Warn user</SelectItem>
              <SelectItem value="content_removed">Remove content</SelectItem>
              <SelectItem value="user_suspended">Suspend user</SelectItem>
              <SelectItem value="user_banned">Ban user</SelectItem>
            </SelectContent>
          </Select>
          <Textarea value={resNotes} onChange={e => setResNotes(e.target.value)} placeholder="Resolution notes (required)" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveModal(null)}>Cancel</Button>
            <Button onClick={handleResolve} disabled={!resNotes.trim()}>Resolve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Tabs>
  )
}
