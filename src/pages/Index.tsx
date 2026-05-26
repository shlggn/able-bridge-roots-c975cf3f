import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { LandingNav } from "@/components/landing/LandingNav"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Search, Calendar, CheckCircle, Star, ArrowRight,
  Video, FileText, Mic, Map, Linkedin, MessageSquare,
  Sparkles, Users, ShieldCheck, Accessibility, Quote, Heart,
} from "lucide-react"
import heroMentee from "@/assets/landing-hero-mentee.jpg"
import mentorPortrait from "@/assets/landing-mentor-portrait.jpg"
import connectionImg from "@/assets/landing-connection.jpg"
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
  }, [user, profile, loading, navigate])
  return { user, loading }
}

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
        .select("user_id, username, headline, avatar_url, verified, average_rating, review_count, community_statement")
        .in("user_id", ids.slice(0, 3))
      if (data) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", data.map(d => d.user_id))
        const pMap = Object.fromEntries((profiles || []).map(p => [p.id, p]))
        setMentors(data.map(m => ({ ...m, ...(pMap[m.user_id] || {}) })))
      }
    })()
  }, [])
  return mentors
}

const services = [
  { icon: Video, title: "Intro Call", desc: "A free 15-minute conversation. No prep, no pressure.", price: "Free" },
  { icon: FileText, title: "Resume Review", desc: "Written feedback from people who hire in disability-inclusive workplaces.", price: "from $25" },
  { icon: Mic, title: "Mock Interview", desc: "Practice answering the questions you're actually afraid of.", price: "from $45" },
  { icon: Map, title: "Career Strategy", desc: "A roadmap built around your strengths and your reality.", price: "from $50" },
  { icon: Linkedin, title: "LinkedIn Polish", desc: "Frame your story for recruiters who get it.", price: "from $30" },
  { icon: MessageSquare, title: "Deep Dive", desc: "60 minutes on the one thing keeping you stuck.", price: "from $60" },
]

const testimonials = [
  { quote: "My mentor lives with ADHD too. In two sessions I had a job-search plan that finally fit my brain — not someone else's.", name: "Sarah T.", role: "Career changer · Toronto" },
  { quote: "I've mentored on three platforms. This is the first one where my disability is treated as expertise, not a footnote.", name: "Marcus D.", role: "Senior Engineer · London" },
  { quote: "The resume review was from a recruiter who specialises in inclusive hiring. She knew exactly what language to use.", name: "Priya K.", role: "Recent grad · Bangalore" },
]

export default function Index() {
  const { user, loading } = useAuthRedirect()
  const featuredMentors = useFeaturedMentors()

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><span className="text-muted-foreground">Loading…</span></div>
  }
  if (user) return <MenteeHome />

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <LandingNav />

      {/* ── HERO BENTO ── */}
      <section className="pt-24 pb-12 md:pt-28 md:pb-16" aria-labelledby="hero-heading">
        <div className="mx-auto max-w-7xl px-4">
          {/* eyebrow */}
          <div className="flex items-center gap-2 mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> Built with the disability community, since 2024
            </span>
          </div>

          <div className="grid grid-cols-12 gap-4 md:gap-5">
            {/* Main headline cell */}
            <div className="col-span-12 lg:col-span-7 rounded-3xl bg-secondary p-8 md:p-12 flex flex-col justify-between min-h-[420px]">
              <div>
                <h1 id="hero-heading" className="font-display text-[2.5rem] leading-[1.05] md:text-6xl lg:text-7xl font-extrabold text-foreground mb-6">
                  Mentorship that<br />
                  <span className="italic font-light text-primary">actually</span> gets you.
                </h1>
                <p className="text-base md:text-lg text-muted-foreground max-w-lg mb-8">
                  AbleBridge pairs you with mentors who share your lived experience — disability, neurodivergence, chronic illness — or the specialist expertise you need to move forward.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link to="/register?role=mentee">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    Find my mentor <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/discover">
                  <Button variant="ghost" size="lg" className="w-full sm:w-auto">Browse mentors</Button>
                </Link>
              </div>
            </div>

            {/* Hero portrait */}
            <div className="col-span-12 lg:col-span-5 rounded-3xl overflow-hidden relative min-h-[420px] bg-muted">
              <img
                src={heroMentee}
                alt="A young woman with a hearing aid smiles during a video mentorship session"
                className="absolute inset-0 h-full w-full object-cover"
                width={1024}
                height={1280}
                loading="eager"
                fetchPriority="high"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-background/95 backdrop-blur rounded-2xl p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Heart className="h-5 w-5 text-primary" aria-hidden="true" />
                </div>
                <div className="text-sm">
                  <p className="font-semibold text-foreground leading-tight">"She just got it."</p>
                  <p className="text-muted-foreground text-xs">Maya, first session with her mentor</p>
                </div>
              </div>
            </div>

            {/* Stat: members */}
            <div className="col-span-6 lg:col-span-3 rounded-3xl bg-primary text-primary-foreground p-6 flex flex-col justify-between">
              <Users className="h-6 w-6" aria-hidden="true" />
              <div>
                <p className="font-display text-4xl md:text-5xl font-extrabold leading-none">2,400+</p>
                <p className="text-sm text-primary-foreground/80 mt-2">members across 32 countries</p>
              </div>
            </div>

            {/* Stat: avg rating */}
            <div className="col-span-6 lg:col-span-3 rounded-3xl bg-background border border-border p-6 flex flex-col justify-between">
              <div className="flex gap-0.5" aria-label="4.9 out of 5 stars">
                {[0,1,2,3,4].map(i => <Star key={i} className="h-4 w-4 fill-primary text-primary" aria-hidden="true" />)}
              </div>
              <div>
                <p className="font-display text-4xl md:text-5xl font-extrabold text-foreground leading-none">4.9</p>
                <p className="text-sm text-muted-foreground mt-2">average session rating</p>
              </div>
            </div>

            {/* WCAG card */}
            <div className="col-span-12 lg:col-span-3 rounded-3xl bg-foreground text-background p-6 flex flex-col justify-between">
              <Accessibility className="h-6 w-6" aria-hidden="true" />
              <div>
                <p className="font-display text-lg font-bold leading-tight">WCAG 2.1 AA</p>
                <p className="text-sm text-background/70 mt-1">Screen-reader tested. Keyboard-first. Always.</p>
              </div>
            </div>

            {/* Mini quote */}
            <div className="col-span-12 lg:col-span-3 rounded-3xl bg-secondary p-6 flex flex-col justify-between">
              <Quote className="h-6 w-6 text-primary" aria-hidden="true" />
              <p className="text-sm text-foreground italic leading-relaxed">
                "The first place online I haven't had to explain my disability before being heard."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" className="py-20 md:py-28" aria-labelledby="hiw-heading">
        <div className="mx-auto max-w-7xl px-4">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-primary uppercase tracking-wider mb-3">How it works</p>
            <h2 id="hiw-heading" className="font-display text-3xl md:text-5xl font-bold text-foreground">
              Three steps. No labyrinth.
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">
              We've sat through the confusing onboarding flows too. Here, you're talking to a real person before the week is out.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              { num: "01", icon: Search, title: "Find someone who's been where you are", desc: "Filter by lived experience, profession, language, or the service you need. Every mentor sets their own community statement." },
              { num: "02", icon: Calendar, title: "Pick a service that fits this week", desc: "A 15-minute intro, a written resume review, a full strategy session. Pay as you go — no subscriptions." },
              { num: "03", icon: MessageSquare, title: "Meet — and message after", desc: "Live video with captions, or async written feedback. Direct messaging unlocks once you've booked, so your inbox stays calm." },
            ].map((step) => (
              <div key={step.num} className="group rounded-3xl border border-border bg-background p-7 hover:border-primary/40 transition-colors">
                <div className="flex items-center justify-between mb-8">
                  <span className="font-display text-5xl font-extrabold text-secondary-foreground/30">{step.num}</span>
                  <div className="h-11 w-11 rounded-2xl bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <step.icon className="h-5 w-5 text-primary group-hover:text-primary-foreground" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SERVICES BENTO ── */}
      <section id="services" className="py-20 md:py-28 bg-surface-alt">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-primary uppercase tracking-wider mb-3">Services</p>
              <h2 className="font-display text-3xl md:text-5xl font-bold text-foreground">
                Pay for what you actually need.
              </h2>
            </div>
            <p className="text-muted-foreground md:text-right md:max-w-sm">
              No retainers. No "premium tiers". Mentors set their own prices and a free intro is always an option.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {services.map((s, i) => (
              <div
                key={s.title}
                className={`rounded-3xl p-6 border border-border bg-background flex flex-col justify-between min-h-[180px] ${i === 0 ? "md:col-span-1 bg-primary text-primary-foreground border-primary" : ""}`}
              >
                <s.icon className={`h-7 w-7 ${i === 0 ? "text-primary-foreground" : "text-primary"}`} aria-hidden="true" />
                <div className="mt-6">
                  <h3 className={`font-display text-lg font-bold mb-1 ${i === 0 ? "text-primary-foreground" : "text-foreground"}`}>{s.title}</h3>
                  <p className={`text-sm mb-3 ${i === 0 ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{s.desc}</p>
                  <span className={`text-xs font-medium ${i === 0 ? "text-primary-foreground" : "text-primary"}`}>{s.price}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── STORY / WHY ── */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
          <div className="order-2 lg:order-1 rounded-3xl overflow-hidden aspect-[4/5] lg:aspect-auto lg:h-[560px]">
            <img
              src={connectionImg}
              alt="Two people holding hands across a sunlit table during a coffee conversation"
              className="h-full w-full object-cover"
              width={1280}
              height={832}
              loading="lazy"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-sm font-medium text-primary uppercase tracking-wider mb-3">Why we built this</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-6 leading-[1.1]">
              You've explained your disability enough times.
            </h2>
            <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
              On most platforms, you're matched with a generalist who treats your access needs as an edge case. Here, your mentor either lives the same reality, or has spent their career inside it.
            </p>
            <ul className="space-y-4">
              {[
                { t: "Mentors verified for lived experience or specialist expertise", d: "Self-disclosed, then reviewed by our community team." },
                { t: "Accessibility built into every screen", d: "Captions, transcripts, screen-reader paths, font and contrast controls." },
                { t: "Direct messaging only after a confirmed booking", d: "No cold DMs. Your inbox stays a safe space." },
                { t: "A 10% platform fee — that's it", d: "Mentors keep 90%. No surprise charges, ever." },
              ].map(item => (
                <li key={item.t} className="flex gap-3">
                  <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-foreground">{item.t}</p>
                    <p className="text-sm text-muted-foreground">{item.d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── FEATURED MENTORS ── */}
      <section className="py-20 md:py-28 bg-secondary">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-12">
            <div>
              <p className="text-sm font-medium text-primary uppercase tracking-wider mb-3">Featured mentors</p>
              <h2 className="font-display text-3xl md:text-5xl font-bold text-foreground">Real people. Real stories.</h2>
            </div>
            <Link to="/discover" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
              See all mentors <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-4 md:gap-5">
            {(featuredMentors.length > 0 ? featuredMentors : [null, null, null]).map((m, i) => (
              <div key={m?.user_id || i} className="bg-background rounded-3xl border border-border p-6 flex flex-col">
                {m ? (
                  <>
                    <div className="flex items-start gap-3 mb-4">
                      <div className="h-14 w-14 rounded-2xl bg-secondary flex items-center justify-center overflow-hidden flex-shrink-0">
                        {m.avatar_url
                          ? <img src={m.avatar_url} alt="" className="h-full w-full object-cover" />
                          : <span className="text-xl font-bold text-primary">{(m.full_name || "M")[0]}</span>}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display font-bold text-foreground flex items-center gap-1 truncate">
                          {m.full_name || m.username}
                          {m.verified && <ShieldCheck className="h-4 w-4 text-primary flex-shrink-0" />}
                        </h3>
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{m.headline}</p>
                      </div>
                    </div>
                    {m.community_statement && (
                      <p className="text-sm text-foreground italic mb-4 line-clamp-3">"{m.community_statement}"</p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-4 border-t border-border">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                        {m.average_rating ? `${m.average_rating.toFixed(1)} · ${m.review_count} reviews` : "New mentor"}
                      </div>
                      <Link to={`/mentor/${m.username}`} className="text-sm font-medium text-primary hover:underline">View →</Link>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                    <div className="h-14 w-14 rounded-2xl bg-muted mb-3" />
                    <p className="text-sm font-medium">Coming soon</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS BENTO ── */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-primary uppercase tracking-wider mb-3">In their words</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold text-foreground">
              The change is small at first. Then it isn't.
            </h2>
          </div>

          <div className="grid grid-cols-12 gap-4 md:gap-5">
            {testimonials.map((t, i) => (
              <div
                key={t.name}
                className={`rounded-3xl p-7 md:p-8 flex flex-col justify-between ${
                  i === 0 ? "col-span-12 md:col-span-7 bg-primary text-primary-foreground min-h-[280px]" :
                  i === 1 ? "col-span-12 md:col-span-5 bg-secondary min-h-[280px]" :
                  "col-span-12 md:col-span-12 bg-foreground text-background"
                }`}
              >
                <Quote className={`h-8 w-8 mb-4 ${i === 0 ? "text-primary-foreground/40" : i === 1 ? "text-primary/40" : "text-background/30"}`} aria-hidden="true" />
                <p className={`text-lg md:text-xl font-display leading-snug mb-6 ${i === 2 ? "max-w-3xl" : ""}`}>
                  "{t.quote}"
                </p>
                <p className={`text-sm font-medium ${i === 0 ? "text-primary-foreground/80" : i === 1 ? "text-muted-foreground" : "text-background/70"}`}>
                  — {t.name}, <span className="font-normal">{t.role}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FOR MENTORS ── */}
      <section className="py-20 md:py-28 bg-surface-alt" aria-labelledby="for-mentors-heading">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid lg:grid-cols-12 gap-4 md:gap-5">
            <div className="lg:col-span-5 rounded-3xl overflow-hidden aspect-square lg:aspect-auto">
              <img
                src={mentorPortrait}
                alt="A mentor working at his desk in warm afternoon light"
                className="h-full w-full object-cover"
                width={1024}
                height={1024}
                loading="lazy"
              />
            </div>
            <div className="lg:col-span-7 rounded-3xl bg-foreground text-background p-8 md:p-12 flex flex-col justify-center">
              <p className="text-sm font-medium text-background/60 uppercase tracking-wider mb-3" id="for-mentors-heading">Become a mentor</p>
              <h2 className="font-display text-3xl md:text-5xl font-bold mb-6 leading-tight">
                Your experience is<br />the curriculum.
              </h2>
              <p className="text-background/70 text-lg mb-8 max-w-lg">
                Set your own rates, your own hours, and the services you actually want to offer. We handle scheduling, payments, and the boring parts.
              </p>
              <div className="grid sm:grid-cols-3 gap-6 mb-8">
                {[
                  { stat: "90%", label: "of every booking, paid weekly" },
                  { stat: "48h", label: "average time to first booking" },
                  { stat: "0", label: "subscription fees, ever" },
                ].map(s => (
                  <div key={s.label}>
                    <p className="font-display text-3xl md:text-4xl font-extrabold text-background">{s.stat}</p>
                    <p className="text-sm text-background/60 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
              <div>
                <Link to="/register?role=mentor">
                  <Button size="lg" className="bg-background text-foreground hover:bg-background/90">
                    Apply to mentor <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h2 className="font-display text-4xl md:text-6xl font-extrabold text-foreground mb-6 leading-[1.05]">
            Your first conversation<br />
            <span className="italic font-light text-primary">is free.</span>
          </h2>
          <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
            Two minutes to sign up. No payment to browse. The mentor who finally gets it is probably already on this platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/register?role=mentee">
              <Button variant="primary" size="lg">Find my mentor <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link to="/register?role=mentor">
              <Button variant="ghost" size="lg">Become a mentor</Button>
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  )
}
