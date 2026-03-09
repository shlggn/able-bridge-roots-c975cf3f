import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Bell, Calendar, MessageSquare, Star, FileText, DollarSign, CheckCircle2 } from "lucide-react"
import { useNotifications, type Notification } from "@/hooks/useNotifications"
import { Button } from "@/components/ui/button"
import { formatDistanceToNow } from "date-fns"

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

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications()
  const [open, setOpen] = React.useState(false)
  const navigate = useNavigate()
  const ref = React.useRef<HTMLDivElement>(null)

  // Close on outside click
  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const handleClick = (n: Notification) => {
    markAsRead(n.id)
    if (n.link) navigate(n.link)
    setOpen(false)
  }

  const displayCount = unreadCount > 99 ? "99+" : unreadCount

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
      >
        <Bell className="h-5 w-5 text-foreground" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground px-1">
            {displayCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 max-h-96 overflow-y-auto rounded-xl border border-border bg-card shadow-lg">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="font-semibold text-sm text-foreground">Notifications</p>
            {unreadCount > 0 && (
              <button onClick={markAllAsRead} className="text-xs text-primary hover:underline">
                Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No notifications yet</p>
          ) : (
            <div>
              {notifications.slice(0, 20).map((n) => {
                const Icon = TYPE_ICONS[n.type] || Bell
                return (
                  <button
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors ${
                      !n.is_read ? "bg-secondary/50" : ""
                    }`}
                  >
                    <Icon className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm ${!n.is_read ? "font-semibold" : ""} text-foreground truncate`}>
                        {n.title}
                      </p>
                      {n.body && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.body}</p>
                      )}
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          <div className="border-t border-border px-4 py-2">
            <button
              onClick={() => { navigate("/notifications"); setOpen(false) }}
              className="text-xs text-primary hover:underline w-full text-center"
            >
              View all notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
