import * as React from "react"
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useAdmin } from "@/hooks/useAdmin"
import { Button } from "@/components/ui/button"
import {
  BarChart3, Users, Star, Calendar, CreditCard, AlertTriangle,
  Megaphone, Settings, ClipboardList, LogOut, Menu, X, Loader2, ShieldX
} from "lucide-react"

const NAV_ITEMS = [
  { label: "Dashboard", path: "/admin", icon: BarChart3 },
  { label: "Users", path: "/admin/users", icon: Users },
  { label: "Mentors & Verification", path: "/admin/mentors", icon: Star },
  { label: "Sessions", path: "/admin/sessions", icon: Calendar },
  { label: "Transactions & Refunds", path: "/admin/transactions", icon: CreditCard },
  { label: "Moderation Queue", path: "/admin/moderation", icon: AlertTriangle },
  { label: "Announcements", path: "/admin/announcements", icon: Megaphone },
  { label: "Platform Settings", path: "/admin/settings", icon: Settings },
  { label: "Audit Log", path: "/admin/audit-log", icon: ClipboardList },
]

export function AdminLayout() {
  const { user, profile, signOut } = useAuth()
  const { isAdmin, loading } = useAdmin()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = React.useState(false)

  React.useEffect(() => { setSidebarOpen(false) }, [location.pathname])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="text-center space-y-4 max-w-md">
          <ShieldX className="h-16 w-16 text-destructive mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Access Restricted</h1>
          <p className="text-muted-foreground">This area is for AbleBridge staff only.</p>
          <Link to="/">
            <Button variant="outline">Back to Home</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-muted">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-foreground/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 z-50 lg:z-auto h-screen w-64 bg-card border-r border-border flex flex-col transition-transform lg:translate-x-0 ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div className="flex items-center justify-between h-14 px-4 border-b border-border">
          <Link to="/admin" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">A</div>
            <span className="font-bold text-sm text-foreground">AbleBridge Admin</span>
          </Link>
          <button className="lg:hidden h-9 w-9 flex items-center justify-center rounded hover:bg-muted" onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2" aria-label="Admin navigation">
          {NAV_ITEMS.map(item => {
            const active = location.pathname === item.path || (item.path !== "/admin" && location.pathname.startsWith(item.path))
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[40px] mb-0.5 ${
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
              {(profile?.full_name || "A").charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{profile?.full_name || "Admin"}</p>
              <p className="text-[10px] text-muted-foreground">Administrator</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start text-xs" onClick={signOut}>
            <LogOut className="h-3.5 w-3.5 mr-1.5" /> Sign Out
          </Button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 flex items-center gap-3 px-4 bg-card border-b border-border">
          <button className="lg:hidden h-9 w-9 flex items-center justify-center rounded hover:bg-muted" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <h2 className="text-sm font-semibold text-foreground">
            {NAV_ITEMS.find(n => location.pathname === n.path || (n.path !== "/admin" && location.pathname.startsWith(n.path)))?.label || "Admin"}
          </h2>
        </header>
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
