import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { supabase } from "@/integrations/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { formatDistanceToNow, format } from "date-fns"

export default function AdminRefunds() {
  const { adminCall } = useAdmin()
  const [refunds, setRefunds] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("refund_requests")
        .select("*, booking:bookings(id, scheduled_at, service_id, mentee_id, mentor_id)")
        .order("created_at", { ascending: false })
        .limit(50)
      setRefunds(data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
    )
  }

  if (refunds.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-4xl mb-3">✅</p>
        <p className="text-lg font-semibold text-gray-900">No refund requests</p>
        <p className="text-sm text-gray-500 mt-1">All clear — nothing to review right now.</p>
      </div>
    )
  }

  const statusColor: Record<string, string> = {
    pending: "warning",
    approved: "success",
    denied: "error",
  }

  return (
    <div className="space-y-4">
      {refunds.map(r => (
        <Card key={r.id}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={(statusColor[r.status] || "neutral") as any} size="sm">
                    {r.status}
                  </Badge>
                  <span className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-900">{r.reason}</p>
                {r.notes && <p className="text-xs text-gray-500 mt-1">{r.notes}</p>}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
