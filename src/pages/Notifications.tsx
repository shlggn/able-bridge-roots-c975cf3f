import * as React from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { useNotifications, type Notification } from "@/hooks/useNotifications"
import { Button } from "@/components/ui/button"
import { Bell, Calendar, MessageSquare, Star, FileText, DollarSign, CheckCircle2 } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { EmptyState } from "@/components/EmptyState"

const TYPE_ICONS: Record<string, React.ElementType> = {
  new_booking: Calendar,
  booking_confirmed: CheckCircle2,
  reminder_24h: Calendar,
  reminder_1h: Bell,
  new_message: MessageSquare,
  review_request: Star,
  async_submitted: FileText,
  async_ready: FileText,
  refund_approved: DollarSign,
  refund_denied: DollarSign,
}

export default function Notifications() {
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications()
  const navigate = useNavigate()

  const handleClick = (n: Notification) => {
    markAsRead(n.id)
    if (n.link) navigate(n.link)
  }

  return (
    <PageLayout>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
          {notifications.some(n => !n.is_read) && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead}>Mark all read</Button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}</div>
        ) : notifications.length === 0 ? (
          <EmptyState icon={Bell} heading="No notifications" description="You're all caught up!" />
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const Icon = TYPE_ICONS[n.type] || Bell
              return (
                <button
                  key={n.id}
                  onClick={() => handleClick(n)}
                  className={`w-full flex items-start gap-3 px-4 py-3 rounded-xl text-left hover:bg-muted/50 transition-colors border border-border ${
                    !n.is_read ? "bg-secondary/50" : "bg-card"
                  }`}
                >
                  <Icon className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!n.is_read ? "font-semibold" : ""} text-foreground`}>{n.title}</p>
                    {n.body && <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>}
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </PageLayout>
  )
}
