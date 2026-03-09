import * as React from "react"
import { Link } from "react-router-dom"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const navLinks = [
  { label: "How It Works", href: "#how-it-works" },
  { label: "Browse Mentors", href: "/discover" },
  { label: "Become a Mentor", href: "/register?role=mentor" },
  { label: "Pricing", href: "#services" },
]

export function LandingNav() {
  const [scrolled, setScrolled] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const hamburgerRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  React.useEffect(() => {
    if (!mobileOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false)
        hamburgerRef.current?.focus()
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [mobileOpen])

  const handleNavClick = (href: string) => {
    setMobileOpen(false)
    if (href.startsWith("#")) {
      document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-colors duration-300",
        scrolled ? "bg-background/95 backdrop-blur border-b border-border shadow-sm" : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 min-h-[44px]" aria-label="AbleBridge home">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-lg">A</div>
          <span className="text-lg font-bold text-foreground">AbleBridge</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navLinks.map((link) =>
            link.href.startsWith("#") ? (
              <button
                key={link.label}
                onClick={() => handleNavClick(link.href)}
                className="px-4 py-2 rounded-lg text-sm font-medium min-h-[44px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                {link.label}
              </button>
            ) : (
              <Link
                key={link.label}
                to={link.href}
                className="px-4 py-2 rounded-lg text-sm font-medium min-h-[44px] flex items-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                {link.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link to="/login"><Button variant="ghost" size="sm">Log In</Button></Link>
          <Link to="/register"><Button variant="primary" size="sm">Sign Up Free</Button></Link>
        </div>

        <button
          ref={hamburgerRef}
          className="md:hidden flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          aria-expanded={mobileOpen}
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {mobileOpen && (
        <>
          <div className="fixed inset-0 z-50 bg-foreground/40" onClick={() => { setMobileOpen(false); hamburgerRef.current?.focus() }} aria-hidden="true" />
          <div className="fixed inset-y-0 right-0 z-50 w-72 bg-background border-l shadow-xl p-5" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <div className="flex justify-end mb-6">
              <button
                onClick={() => { setMobileOpen(false); hamburgerRef.current?.focus() }}
                className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {navLinks.map((link) =>
                link.href.startsWith("#") ? (
                  <button
                    key={link.label}
                    onClick={() => handleNavClick(link.href)}
                    className="px-4 py-3 rounded-lg text-sm font-medium min-h-[48px] text-left text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    {link.label}
                  </button>
                ) : (
                  <Link
                    key={link.label}
                    to={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-4 py-3 rounded-lg text-sm font-medium min-h-[48px] flex items-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    {link.label}
                  </Link>
                )
              )}
            </nav>
            <div className="mt-6 pt-6 border-t space-y-2">
              <Link to="/login" className="block" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" className="w-full">Log In</Button>
              </Link>
              <Link to="/register" className="block" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">Sign Up Free</Button>
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  )
}
