import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { LandingNav } from "@/components/landing/LandingNav"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Search, Calendar, TrendingUp, CheckCircle, X as XIcon, Star,
  Video, FileText, Mic, Map, Linkedin, MessageSquare, Volume2, Palette, ChevronLeft, ChevronRight
} from "lucide-react"
import heroImg from "@/assets/hero-illustration.png"
import MenteeHome from "./MenteeHome"

// ── Auth redirect (mentors only) ──
function useAuthRedirect() {
  const { user, profile, loading } = useAuth()
  const navigate = useNavigate()
  React.useEffect(() => {
    if (loading || !user) return
    if (profile?.role === "mentor" || profile?.role === "both") {
      navigate("/mentor/dashboard", { replace: true })
    }
    // Mentees stay on "/" and see MenteeHome
  }, [user, profile, loading, navigate])
  return { user, loading }
}

// ── Featured Mentors hook ──
function useFeaturedMentors() {
  const [mentors, setMentors] = React.useState<any[]>([])
  React.useEffect(() => {
    ;(async () => {
      const { data: setting } = await supabase
        .from("platform_settings")
        .select("value")
        .eq("key", "featured_mentor_ids")
        .maybeSingle()
      const ids = (setting?.value as string[]) || []
      if (ids.length === 0) return
      const { data } = await supabase
        .from("mentor_profiles")
        .select("user_id, username, headline, avatar_url, verified, average_rating, review_count, community_statement, accessibility_offerings")
        .in("user_id", ids.slice(0, 3))
      if (data) {
        // get profiles for names
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, expertise_areas")
          .in("id", data.map(d => d.user_id))
        const pMap = Object.fromEntries((profiles || []).map(p => [p.id, p]))
        setMentors(data.map(m => ({ ...m, ...(pMap[m.user_id] || {}) })))
      }
    })()
  }, [])
  return mentors
}

// ── Services data ──
const services = [
  { icon: Video, title: "15-min Intro Call", desc: "A quick first conversation. No prep needed.", price: "Free" },
  { icon: FileText, title: "Resume Review", desc: "Upload your resume and receive detailed written feedback.", price: "From $25" },
  { icon: Mic, title: "Mock Interview", desc: "Practice your interview with real-time feedback from an expert.", price: "From $45" },
  { icon: Map, title: "Job Search Strategy", desc: "Build a personalised plan to find and land your next role.", price: "From $50" },
  { icon: Linkedin, title: "LinkedIn Review", desc: "Make your profile stand out to recruiters and hiring managers.", price: "From $30" },
  { icon: MessageSquare, title: "Career Deep Dive", desc: "A 60-minute session to tackle your biggest career challenge.", price: "From $60" },
]

const testimonials = [
  { quote: "AbleBridge connected me with a mentor who had navigated the exact same challenges with his ADHD. Within two sessions I had a completely new approach to my job search.", name: "Sarah T.", role: "Career changer" },
  { quote: "As a mentor, I finally feel like I'm in a space where my disability experience is an asset, not something to work around.", name: "Marcus D.", role: "Software Engineer" },
  { quote: "I was able to get a resume review from a recruiter who specialises in disability inclusion. She knew exactly what language to use.", name: "Priya K.", role: "Graduate" },
]

const otherPlatform = [
  "Built for the mainstream — disability is an afterthought",
  "Generic matching with no community understanding",
  "Complicated dashboards and confusing flows",
  "No awareness of accessibility needs in sessions",
  "Mentors who've never experienced disability challenges",
]
const ableBridge = [
  "Purpose-built for the disability community",
  "Mentors who share your lived experience or specialist expertise",
  "Book a session in 3 steps — nothing complicated",
  "Accessibility baked into every interaction",
  "A safe, moderated community you can trust",
]

export default function Index() {
  const { user, loading } = useAuthRedirect()
  const featuredMentors = useFeaturedMentors()
  const carouselRef = React.useRef<HTMLDivElement>(null)

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><span className="text-muted-foreground">Loading…</span></div>
  }

  // Logged-in mentees see their home page
  if (user) {
    return <MenteeHome />
  }

  const scrollCarousel = (dir: number) => {
    carouselRef.current?.scrollBy({ left: dir * 300, behavior: "smooth" })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <LandingNav />

      {/* ── HERO ── */}
      <section className="bg-secondary min-h-[100vh] md:min-h-screen flex items-center pt-16" aria-labelledby="hero-heading">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 id="hero-heading" className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground leading-tight mb-6">
              Mentorship built for your journey.
              <br />
              <span className="text-primary">Not as an afterthought.</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl">
              AbleBridge connects people with disabilities to mentors who truly get it — for career growth, job search support, skill building, and beyond.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <Link to="/register?role=mentee">
                <Button variant="primary" size="lg" className="w-full sm:w-auto">Find My Mentor →</Button>
              </Link>
              <Link to="/register?role=mentor">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">Become a Mentor</Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Free to browse · No commitment · Built with the community, for the community
            </p>
            <div
              className="inline-flex items-center gap-2 bg-secondary rounded-full px-4 py-2 text-xs font-medium text-secondary-foreground border border-border"
              aria-label="AbleBridge meets WCAG 2.1 Level AA accessibility standards"
            >
              <CheckCircle className="h-4 w-4 text-success" aria-hidden="true" />
              WCAG 2.1 AA Compliant
            </div>
          </div>
          <div className="flex justify-center">
            <img
              src={heroImg}
              alt="Two people in a mentorship conversation"
              className="w-full max-w-md"
              width={500}
              height={500}
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="bg-background py-20" aria-labelledby="hiw-heading">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h2 id="hiw-heading" className="text-3xl font-bold text-foreground mb-3">Finding your mentor is simple.</h2>
          <p className="text-muted-foreground mb-12 max-w-xl mx-auto">No complicated setup. No confusing dashboards. Just help when you need it.</p>
          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Decorative connectors */}
            <div className="hidden md:block absolute top-12 left-1/3 w-1/3 border-t-2 border-dashed border-border" aria-hidden="true" />
            <div className="hidden md:block absolute top-12 right-0 w-1/3 border-t-2 border-dashed border-border" aria-hidden="true" />
            {[
              { icon: Search, num: "1", title: "Browse mentors who understand your journey", desc: "Filter by expertise, disability experience, and service type" },
              { icon: Calendar, num: "2", title: "Pick the service that fits your need right now", desc: "Resume review, interview prep, career chat, job search strategy — you choose" },
              { icon: TrendingUp, num: "3", title: "Book, meet, and grow at your own pace", desc: "Free and paid options. Async or live. Everything is flexible." },
            ].map((step) => (
              <div key={step.num} className="flex flex-col items-center">
                <div className="relative mb-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
                    <step.icon className="h-7 w-7 text-primary" aria-hidden="true" />
                  </div>
                  <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">{step.num}</span>
                </div>
                <h3 className="font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground max-w-xs">{step.desc}</p>
              </div>
            ))}
          </div>
          <Link to="/discover" className="mt-10 inline-block">
            <Button variant="secondary" size="lg">Start Browsing Mentors →</Button>
          </Link>
        </div>
      </section>

      {/* ── SERVICES SHOWCASE ── */}
      <section id="services" className="bg-surface-alt py-20" aria-labelledby="services-heading">
        <div className="mx-auto max-w-7xl px-4">
          <h2 id="services-heading" className="text-3xl font-bold text-foreground text-center mb-10">Whatever you need, there's a service for it.</h2>
          {/* Desktop grid, mobile carousel */}
          <div className="hidden md:grid md:grid-cols-3 gap-6">
            {services.map((s) => (
              <div key={s.title} className="bg-background rounded-xl border border-border shadow-sm p-6">
                <s.icon className="h-10 w-10 text-primary mb-4" aria-hidden="true" />
                <h3 className="font-semibold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground mb-3">{s.desc}</p>
                <Badge variant="secondary" className="text-xs">{s.price}</Badge>
              </div>
            ))}
          </div>
          <div className="md:hidden relative" role="region" aria-label="Service types carousel">
            <div ref={carouselRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-none" onKeyDown={(e) => { if (e.key === "ArrowRight") scrollCarousel(1); if (e.key === "ArrowLeft") scrollCarousel(-1) }} tabIndex={0}>
              {services.map((s) => (
                <div key={s.title} className="bg-background rounded-xl border border-border shadow-sm p-6 min-w-[260px] snap-start flex-shrink-0">
                  <s.icon className="h-10 w-10 text-primary mb-4" aria-hidden="true" />
                  <h3 className="font-semibold text-foreground mb-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3">{s.desc}</p>
                  <Badge variant="secondary" className="text-xs">{s.price}</Badge>
                </div>
              ))}
            </div>
            <div className="flex justify-center gap-2 mt-2">
              <button onClick={() => scrollCarousel(-1)} className="h-10 w-10 rounded-full bg-background border border-border flex items-center justify-center" aria-label="Previous">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button onClick={() => scrollCarousel(1)} className="h-10 w-10 rounded-full bg-background border border-border flex items-center justify-center" aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── WHY ABLEBRIDGE ── */}
      <section className="bg-background py-20" aria-labelledby="why-heading">
        <div className="mx-auto max-w-4xl px-4">
          <h2 id="why-heading" className="text-3xl font-bold text-foreground text-center mb-10">Built different. Because you deserve better.</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-border bg-muted p-6">
              <h3 className="font-semibold text-muted-foreground mb-4 flex items-center gap-2">
                <XIcon className="h-4 w-4" aria-hidden="true" /> Other platforms
              </h3>
              <ul className="space-y-3">
                {otherPlatform.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <XIcon className="h-4 w-4 mt-0.5 flex-shrink-0 text-error" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border-2 border-primary bg-secondary p-6">
              <h3 className="font-semibold text-primary mb-4 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" aria-hidden="true" /> AbleBridge
              </h3>
              <ul className="space-y-3">
                {ableBridge.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-foreground">
                    <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-success" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURED MENTORS ── */}
      <section className="bg-secondary py-20" aria-labelledby="mentors-heading">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h2 id="mentors-heading" className="text-3xl font-bold text-foreground mb-2">Meet some of our mentors.</h2>
          <p className="text-muted-foreground mb-10">Real professionals. Real experience. Real community.</p>
          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {(featuredMentors.length > 0 ? featuredMentors : [null, null, null]).map((m, i) => (
              <div key={m?.user_id || i} className="bg-background rounded-xl shadow-sm border border-border p-6 text-left">
                {m ? (
                  <>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-16 w-16 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
                        {m.avatar_url ? <img src={m.avatar_url} alt="" className="h-full w-full object-cover" /> : <span className="text-2xl font-bold text-primary">{(m.full_name || "M")[0]}</span>}
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground flex items-center gap-1">
                          {m.full_name || m.username}
                          {m.verified && <CheckCircle className="h-4 w-4 text-primary" />}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-1">{m.headline}</p>
                      </div>
                    </div>
                    {m.community_statement && <Badge variant="secondary" className="text-xs mb-2">{m.community_statement.slice(0, 50)}</Badge>}
                    <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
                      <Star className="h-4 w-4 text-warning" />
                      {m.average_rating ? `${m.average_rating.toFixed(1)} (${m.review_count})` : "New mentor"}
                    </div>
                    <Link to={`/mentor/${m.username}`}><Button variant="secondary" size="sm" className="w-full">View Profile</Button></Link>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                    <div className="h-16 w-16 rounded-full bg-muted mb-3" />
                    <p className="text-sm font-medium">Coming soon</p>
                  </div>
                )}
              </div>
            ))}
          </div>
          <Link to="/discover"><Button variant="primary" size="lg">Browse all mentors →</Button></Link>
        </div>
      </section>

      {/* ── FOR MENTORS ── */}
      <section className="bg-[#1A1A2E] text-white py-20" aria-labelledby="for-mentors-heading">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid md:grid-cols-2 gap-12 mb-12">
            <div>
              <h3 className="text-2xl font-bold mb-4">Share your journey. Build your impact.</h3>
              <p className="text-white/70 mb-6">You've navigated career challenges that most people will never understand. Your experience is exactly what someone else needs right now.</p>
              <ul className="space-y-3">
                {["Set your own services, prices, and schedule", "Accept only the bookings that fit your time", "Build a reputation in the community that knows you"].map(t => (
                  <li key={t} className="flex items-start gap-2 text-sm"><CheckCircle className="h-4 w-4 mt-0.5 text-success flex-shrink-0" />{t}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-4">Your expertise changes lives.</h3>
              <p className="text-white/70 mb-6">Whether you're a disability employment consultant, HR professional, occupational therapist, or inclusion advocate — your skills are needed here.</p>
              <ul className="space-y-3">
                {["Reach people who need your specialist knowledge", "Offer free intro sessions to build trust", "Make a tangible difference in someone's career"].map(t => (
                  <li key={t} className="flex items-start gap-2 text-sm"><CheckCircle className="h-4 w-4 mt-0.5 text-success flex-shrink-0" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="text-center" id="for-mentors-heading">
            <Link to="/register?role=mentor">
              <Button size="lg" className="bg-white text-[#1A1A2E] hover:bg-white/90">Apply to Mentor →</Button>
            </Link>
            <p className="text-white/60 text-sm mt-4">Join hundreds of mentors already making a difference.</p>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="bg-background py-20" aria-labelledby="trust-heading">
        <div className="mx-auto max-w-7xl px-4">
          <h2 id="trust-heading" className="text-3xl font-bold text-foreground text-center mb-10">Trusted by the community.</h2>
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            {testimonials.map((t) => (
              <div key={t.name} className="rounded-xl border border-border p-6">
                <span className="text-4xl text-primary leading-none" aria-hidden="true">"</span>
                <p className="text-sm text-foreground mb-4">{t.quote}</p>
                <p className="text-sm font-medium text-muted-foreground">— {t.name}, {t.role}</p>
              </div>
            ))}
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">In partnership with disability organisations worldwide</p>
            <div className="flex flex-wrap justify-center gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-12 w-28 rounded-lg bg-muted flex items-center justify-center">
                  <span className="text-xs text-muted-foreground">Partner</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── ACCESSIBILITY COMMITMENT ── */}
      <section className="bg-primary py-20" aria-labelledby="a11y-heading">
        <div className="mx-auto max-w-2xl px-4 text-center text-primary-foreground">
          <h2 id="a11y-heading" className="text-3xl font-bold mb-8">Accessibility isn't a feature. It's who we are.</h2>
          <div className="grid gap-6 text-left mb-8">
            {[
              { icon: CheckCircle, title: "WCAG 2.1 AA Certified", desc: "Every screen, every interaction — built to the highest accessibility standard." },
              { icon: Volume2, title: "Screen Reader Optimised", desc: "Fully compatible with NVDA, JAWS, VoiceOver, and TalkBack." },
              { icon: Palette, title: "Customisable for Every User", desc: "Adjust font size, contrast, motion, and font face to suit your needs." },
            ].map((p) => (
              <div key={p.title} className="flex gap-4">
                <p.icon className="h-6 w-6 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold mb-1">{p.title}</h3>
                  <p className="text-sm text-primary-foreground/80">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/accessibility" className="text-sm underline text-primary-foreground hover:text-primary-foreground/80">
              Read our full Accessibility Statement →
            </Link>
            <a href="mailto:accessibility@ablebridge.com" className="text-sm underline text-primary-foreground hover:text-primary-foreground/80">
              Found an issue? Tell us →
            </a>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="bg-background py-20 text-center" aria-labelledby="cta-heading">
        <div className="mx-auto max-w-xl px-4">
          <h2 id="cta-heading" className="text-3xl font-bold text-foreground mb-3">Ready to find your mentor?</h2>
          <p className="text-muted-foreground mb-8">It takes 2 minutes to sign up. Browsing is always free.</p>
          <Link to="/register?role=mentee">
            <Button variant="primary" size="lg">Find My Mentor →</Button>
          </Link>
          <div className="mt-4">
            <Link to="/register?role=mentor" className="text-sm text-primary hover:underline">
              Or become a mentor →
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  )
}
