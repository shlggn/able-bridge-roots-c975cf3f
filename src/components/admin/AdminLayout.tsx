import * as React from "react"
import { Link, useLocation, Outlet } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useAdmin } from "@/hooks/useAdmin"
import { supabase } from "@/integrations/supabase/client"
import {
  LayoutDashboard, Users, Star, CalendarDays, CreditCard, RefreshCcw,
  AlertTriangle, Megaphone, Settings, ClipboardList, LogOut, Menu, X,
  Loader2, ShieldX, Bell, ExternalLink
} from "lucide-react"
import { formatDistanceToNow } from "date-fns"

const NAV_ITEMS = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { label: "Users", path: "/admin/users", icon: Users },
  { label: "Mentors & Verification", path: "/admin/mentors", icon: Star },
  { label: "Sessions", path: "/admin/sessions", icon: CalendarDays },
  { label: "Transactions", path: "/admin/transactions", icon: CreditCard },
  { label: "Refund Requests", path: "/admin/refunds", icon: RefreshCcw, badgeKey: "refunds" as const },
  { label: "Moderation Queue", path: "/admin/moderation", icon: AlertTriangle, badgeKey: "moderation" as const },
  { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
  { label: "Platform Settings", path: "/admin/settings", icon: Settings },
  { label: "Audit Log", path: "/admin/audit-log", icon: ClipboardList },
]

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/users": "Users",
  "/admin/mentors": "Mentors & Verification",
  "/admin/sessions": "Sessions",
  "/admin/transactions": "Transactions",
  "/admin/refunds": "Refund Requests",
  "/admin/moderation": "Moderation Queue",
  "/admin/announcements": "Announcements",
  "/admin/settings": "Platform Settings",
  "/admin/audit-log": "Audit Log",
}

/* ── Badge counts hook ── */
function useAdminBadges() {
  const [badges, setBadges] = React.useState({ refunds: 0, moderation: 0 })

  const load = React.useCallback(async () => {
    const [refunds, reports] = await Promise.all([
      supabase.from("refund_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("moderation_reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ])
    setBadges({ refunds: refunds.count || 0, moderation: reports.count || 0 })
  }, [])

  React.useEffect(() => {
    load()
    const interval = setInterval(load, 60_000)
    return () => clearInterval(interval)
  }, [load])

  return badges
}

/* ── Notification bell ── */
function AdminNotificationBell() {
  const { user } = useAuth()
  const [open, setOpen] = React.useState(false)
  const [notifications, setNotifications] = React.useState<any[]>([])
  const panelRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!user) return
    supabase.from("notifications").select("*").eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setNotifications(data || []))
  }, [user])

  const unreadCount = notifications.filter(n => !n.is_read).length

  const markAllRead = async () => {
    if (!user) return
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false)
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  // Close on outside click
  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative h-10 w-10 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
      >
        <Bell className="h-5 w-5 text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-white text-[9px] font-bold">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-80 max-h-80 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-semibold text-gray-900">Notifications</p>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-indigo-600 hover:underline">Mark all read</button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="p-4 text-sm text-gray-500 text-center">No notifications yet</p>
          ) : (
            notifications.map(n => (
              <div key={n.id} className={`px-4 py-3 border-b border-gray-50 ${!n.is_read ? "bg-indigo-50/50" : ""}`}>
                <p className="text-sm font-medium text-gray-900">{n.title}</p>
                {n.body && <p className="text-xs text-gray-500 mt-0.5">{n.body}</p>}
                <p className="text-[10px] text-gray-400 mt-1">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

/* ── Main Admin Layout ── */
export function AdminLayout() {
  const { user, profile, signOut } = useAuth()
  const { isAdmin, loading } = useAdmin()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  const badges = useAdminBadges()

  React.useEffect(() => { setSidebarOpen(false) }, [location.pathname])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "#F3F4F6" }}>
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "#F3F4F6" }}>
        <div className="text-center space-y-4 max-w-md">
          <ShieldX className="h-16 w-16 text-red-500 mx-auto" />
          <h1 className="text-2xl font-bold text-gray-900">Access Restricted</h1>
          <p className="text-gray-500">This area is for AbleBridge staff only.</p>
          <Link to="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            ← Go to home page
          </Link>
        </div>
      </div>
    )
  }

  const currentTitle = Object.entries(PAGE_TITLES).find(([path]) => {
    if (path === "/admin") return location.pathname === "/admin"
    return location.pathname.startsWith(path)
  })?.[1] || "Admin"

  const isActive = (path: string) => {
    if (path === "/admin") return location.pathname === "/admin"
    return location.pathname.startsWith(path)
  }

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "#F3F4F6" }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ── SIDEBAR ── */}
      <aside
        className={`fixed lg:static z-50 h-full flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ width: 260, background: "#1E1E2E", color: "#fff", flexShrink: 0 }}
      >
        {/* Logo area */}
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: "#5B5EA6", color: "#fff" }}>
                A
              </div>
              <span className="font-bold text-white text-sm">AbleBridge</span>
            </Link>
            <button
              className="lg:hidden h-9 w-9 flex items-center justify-center rounded-lg hover:bg-white/10 text-white"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p style={{ fontSize: 11, letterSpacing: 2, color: "#9CA3AF", marginTop: 8, textTransform: "uppercase" }}>
            Admin Panel
          </p>
        </div>

        <div style={{ height: 1, background: "rgba(255,255,255,0.1)", margin: "0 20px" }} />

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-3 px-3" aria-label="Admin navigation">
          {NAV_ITEMS.map(item => {
            const active = isActive(item.path)
            const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? "page" : undefined}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-0.5"
                style={{
                  minHeight: 44,
                  color: active ? "#fff" : "#9CA3AF",
                  background: active ? "rgba(91,94,166,0.15)" : "transparent",
                  borderLeft: active ? "4px solid #5B5EA6" : "4px solid transparent",
                }}
                onMouseEnter={e => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.05)";
                    (e.currentTarget as HTMLElement).style.color = "#fff"
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    (e.currentTarget as HTMLElement).style.background = "transparent";
                    (e.currentTarget as HTMLElement).style.color = "#9CA3AF"
                  }
                }}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {badgeCount > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold px-1.5">
                    {badgeCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Bottom section */}
        <div>
          <div style={{ height: 1, background: "rgba(255,255,255,0.1)", margin: "0 20px" }} />
          <div className="px-4 py-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: "#5B5EA6", color: "#fff" }}>
                {(profile?.full_name || "A").charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white truncate">{profile?.full_name || "Admin"}</p>
                <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium" style={{ background: "rgba(91,94,166,0.3)", color: "#A5A6F6" }}>
                  Admin
                </span>
              </div>
            </div>
            <button
              onClick={signOut}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{ color: "#9CA3AF", minHeight: 44 }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.05)"; (e.currentTarget as HTMLElement).style.color = "#fff" }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = "transparent"; (e.currentTarget as HTMLElement).style.color = "#9CA3AF" }}
            >
              <LogOut className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* ── MAIN AREA ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Top bar */}
        <header
          className="flex items-center gap-3 shrink-0"
          style={{ height: 64, padding: "0 24px", background: "#fff", borderBottom: "1px solid #E5E7EB", position: "sticky", top: 0, zIndex: 40 }}
        >
          <button
            className="lg:hidden h-10 w-10 flex items-center justify-center rounded-lg hover:bg-gray-100"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5 text-gray-600" />
          </button>

          <h1 className="text-xl font-bold text-gray-900 flex-1">{currentTitle}</h1>

          <div className="flex items-center gap-2">
            <AdminNotificationBell />
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              View live site <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <div className="flex items-center gap-2 ml-1">
              <div className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: "#EEF2FF", color: "#5B5EA6" }}>
                {(profile?.full_name || "A").charAt(0)}
              </div>
              <span className="hidden sm:block text-sm font-medium text-gray-700">{profile?.full_name || "Admin"}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: "auto", padding: 24 }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
