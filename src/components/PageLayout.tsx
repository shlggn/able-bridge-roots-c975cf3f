import * as React from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Menu, LogOut } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useFeatureFlag } from "@/hooks/useFeatureFlag"
import { useAdmin } from "@/hooks/useAdmin"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { NotificationBell } from "@/components/NotificationBell"

function TopNav() {
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, profile, signOut } = useAuth()
  const { isAdmin } = useAdmin()
  const goalsEnabled = useFeatureFlag("feature_goals")
  const analyticsEnabled = useFeatureFlag("feature_mentor_analytics")

  const isMentor = profile?.role === "mentor" || profile?.role === "both"

  // Redirect admins to admin panel if they land on regular pages
  React.useEffect(() => {
    if (isAdmin && user && !location.pathname.startsWith("/admin") && !location.pathname.startsWith("/mentor/") && location.pathname !== "/") {
      navigate("/admin", { replace: true })
    }
  }, [isAdmin, user, location.pathname, navigate])

  const navLinks = React.useMemo(() => {
    if (isAdmin) {
      return [
        { label: "Admin Panel", path: "/admin" },
      ]
    }

    if (isMentor) {
      const links = [
        { label: "Dashboard", path: "/mentor/dashboard" },
        { label: "Sessions", path: "/sessions" },
        { label: "Messages", path: "/messages" },
        { label: "My Mentees", path: "/mentor/mentees" },
        { label: "My Services", path: "/mentor/services" },
        { label: "Availability", path: "/mentor/availability" },
        { label: "Schedule", path: "/mentor/schedule" },
        { label: "Payouts", path: "/mentor/payouts" },
        { label: "Billing", path: "/billing" },
      ]
      if (analyticsEnabled) {
        links.push({ label: "Analytics", path: "/mentor/analytics" })
      }
      return links
    }

    // Mentee nav
    const links = [
      { label: "Home", path: "/" },
      { label: "Discover", path: "/discover" },
      { label: "Sessions", path: "/sessions" },
      { label: "Messages", path: "/messages" },
      { label: "Saved", path: "/discover/saved" },
      { label: "Billing", path: "/billing" },
    ]
    if (goalsEnabled) {
      links.push(
        { label: "Goals", path: "/goals" },
        { label: "Progress", path: "/progress" },
      )
    }
    return links
  }, [isAdmin, isMentor, goalsEnabled, analyticsEnabled])

  React.useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  React.useEffect(() => {
    if (!mobileOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false)
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [mobileOpen])

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 min-h-[44px]" aria-label="AbleBridge home">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-lg">A</div>
          <span className="text-lg font-bold text-foreground">AbleBridge</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`px-4 py-2 rounded-lg text-sm font-medium min-h-[44px] flex items-center transition-colors ${
                location.pathname === link.path
                  ? "bg-secondary text-secondary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <NotificationBell />
              <span className="text-sm text-muted-foreground">{profile?.full_name || user.email}</span>
              <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">Sign up</Button>
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-[60] bg-foreground/60" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <div className="fixed inset-y-0 right-0 z-[70] w-72 border-l border-border bg-background p-5 shadow-2xl opacity-100" role="dialog" aria-label="Mobile navigation">
            <div className="absolute inset-0 -z-10 bg-background" aria-hidden="true" />
            <div className="flex justify-end mb-6">
              <button
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`px-4 py-3 rounded-lg text-sm font-medium min-h-[44px] flex items-center transition-colors ${
                    location.pathname === link.path
                      ? "bg-secondary text-secondary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="mt-6 pt-6 border-t space-y-2">
              {user ? (
                <Button variant="ghost" className="w-full justify-start" onClick={signOut}>
                  <LogOut className="h-4 w-4 mr-2" /> Sign out
                </Button>
              ) : (
                <>
                  <Link to="/login" className="block"><Button variant="ghost" className="w-full">Log in</Button></Link>
                  <Link to="/register" className="block"><Button variant="primary" className="w-full">Sign up</Button></Link>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto max-w-7xl px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} AbleBridge. Built for the disability community.
        </p>
        <div className="flex items-center gap-4 text-sm">
          <Link to="/design-system" className="text-muted-foreground hover:text-foreground min-h-[44px] flex items-center">
            Design System <span className="text-xs ml-1">(dev)</span>
          </Link>
        </div>
      </div>
    </footer>
  )
}

interface PageLayoutProps {
  children: React.ReactNode
}

export function PageLayout({ children }: PageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  )
}
