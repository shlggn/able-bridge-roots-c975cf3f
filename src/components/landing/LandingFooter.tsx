import { Link } from "react-router-dom"
import { Linkedin, Twitter, Instagram } from "lucide-react"

const footerColumns = [
  {
    title: "Platform",
    links: [
      { label: "How It Works", href: "#how-it-works" },
      { label: "Browse Mentors", href: "/discover" },
      { label: "Become a Mentor", href: "/register?role=mentor" },
      { label: "Pricing", href: "#services" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Centre", href: "#" },
      { label: "Contact Us", href: "mailto:support@ablebridge.com" },
      { label: "Accessibility", href: "/accessibility" },
      { label: "Safety & Trust", href: "#" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Cookie Policy", href: "#" },
      { label: "Accessibility Statement", href: "/accessibility" },
    ],
  },
]

const socials = [
  { icon: Linkedin, label: "AbleBridge on LinkedIn (opens in new tab)", href: "#" },
  { icon: Twitter, label: "AbleBridge on X (opens in new tab)", href: "#" },
  { icon: Instagram, label: "AbleBridge on Instagram (opens in new tab)", href: "#" },
]

export function LandingFooter() {
  return (
    <footer className="bg-[#2C2C3E] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#5B5EA6] font-bold text-lg">A</div>
              <span className="text-lg font-bold">AbleBridge</span>
            </div>
            <p className="text-sm text-white/70 mb-4">Mentorship for every journey.</p>
            <div className="flex gap-3">
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="font-semibold text-sm mb-3">{col.title}</h3>
              <ul className="space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("/") ? (
                      <Link to={link.href} className="text-sm text-white/70 hover:text-white transition-colors min-h-[44px] inline-flex items-center">
                        {link.label}
                      </Link>
                    ) : link.href.startsWith("mailto:") ? (
                      <a href={link.href} className="text-sm text-white/70 hover:text-white transition-colors min-h-[44px] inline-flex items-center">
                        {link.label}
                      </a>
                    ) : (
                      <span className="text-sm text-white/70 min-h-[44px] inline-flex items-center">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/60">
            © {new Date().getFullYear()} AbleBridge. Built with the disability community, for the disability community.
          </p>
          <span className="text-xs text-white/40">🌐 English (US)</span>
        </div>
      </div>
    </footer>
  )
}
