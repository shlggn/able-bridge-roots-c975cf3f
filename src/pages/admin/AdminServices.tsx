import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { format } from "date-fns"

export default function AdminServices() {
  const { adminCall } = useAdmin()
  const [services, setServices] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    async function load() {
      const res = await adminCall("get_services_overview")
      setServices(res.services || [])
      setLoading(false)
    }
    load()
  }, [adminCall])

  if (loading) return <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>

  const active = services.filter(s => s.is_active && !s.is_draft)
  const drafts = services.filter(s => s.is_draft)
  const inactive = services.filter(s => !s.is_active && !s.is_draft)

  return (
    <div className="space-y-4">
      <div className="flex gap-4 text-sm text-muted-foreground">
        <span>Total: <strong className="text-foreground">{services.length}</strong></span>
        <span>Active: <strong className="text-foreground">{active.length}</strong></span>
        <span>Drafts: <strong className="text-foreground">{drafts.length}</strong></span>
        <span>Inactive: <strong className="text-foreground">{inactive.length}</strong></span>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Service</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Mentor</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Type</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Price</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Bookings</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Created</th>
            </tr>
          </thead>
          <tbody>
            {services.map(s => (
              <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground truncate max-w-[200px]">{s.title}</p>
                  <p className="text-[10px] text-muted-foreground">{s.delivery_format}</p>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{s.mentor_name || "—"}</td>
                <td className="px-4 py-3 hidden md:table-cell"><Badge variant="outline" className="text-xs">{s.type}</Badge></td>
                <td className="px-4 py-3 hidden md:table-cell text-foreground">{s.is_free ? "Free" : `$${s.price_usd}`}</td>
                <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{s.booking_count || 0}</td>
                <td className="px-4 py-3">
                  {s.is_draft ? (
                    <Badge variant="secondary" className="text-xs">Draft</Badge>
                  ) : s.is_active ? (
                    <Badge variant="default" className="text-xs">Active</Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs">Inactive</Badge>
                  )}
                </td>
                <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{format(new Date(s.created_at), "MMM d, yyyy")}</td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">No services</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
