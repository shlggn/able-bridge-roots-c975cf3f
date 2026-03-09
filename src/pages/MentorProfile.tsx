import * as React from "react"
import { useParams, Link } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { PageLayout } from "@/components/PageLayout"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { EmptyState } from "@/components/EmptyState"
import { Skeleton } from "@/components/ui/skeleton"
import { ServiceCards } from "@/components/mentor/ServiceCards"
import { ReviewsTab } from "@/components/ReviewsTab"
import {
  ArrowLeft, MapPin, Globe, Clock, CheckCircle2, Heart,
  ExternalLink, Briefcase, Shield, MessageSquare, Star, BookOpen,
} from "lucide-react"
import type { WorkExperience, ExternalLink as LinkType } from "@/hooks/useMentorProfile"

interface MentorData {
  user_id: string
  username: string
  headline: string
  bio: string
  community_statement: string
  avatar_url: string
  location: string
  timezone: string
  languages: string[]
  work_experience: WorkExperience[]
  accessibility_offerings: string[]
  response_time: string
  verified: boolean
  total_sessions: number
  average_rating: number | null
  review_count: number
  created_at: string
}

const RESPONSE_LABELS: Record<string, string> = {
  within_few_hours: "Within a few hours",
  within_24h: "Within 24 hours",
  within_48h: "Within 48 hours",
  within_week: "Within a week",
}

export default function MentorProfile() {
  const { username } = useParams<{ username: string }>()
  const { user, profile: authProfile } = useAuth()
  const [mentor, setMentor] = React.useState<MentorData | null>(null)
  const [mentorProfile, setMentorProfile] = React.useState<{ full_name: string; disability_types: string[]; disability_visibility: string } | null>(null)
  const [links, setLinks] = React.useState<LinkType[]>([])
  const [loading, setLoading] = React.useState(true)
  const [notFound, setNotFound] = React.useState(false)

  React.useEffect(() => {
    async function load() {
      if (!username) return
      const { data: mp } = await supabase
        .from("mentor_profiles")
        .select("*")
        .eq("username", username)
        .single()

      if (!mp) {
        setNotFound(true)
        setLoading(false)
        return
      }

      const we = Array.isArray(mp.work_experience) ? mp.work_experience as unknown as WorkExperience[] : []
      setMentor({ ...mp, work_experience: we } as unknown as MentorData)

      // Get full name + disability info from profiles
      const { data: prof } = await supabase
        .from("profiles")
        .select("full_name, disability_types, disability_visibility")
        .eq("id", mp.user_id)
        .single()
      if (prof) setMentorProfile(prof as { full_name: string; disability_types: string[]; disability_visibility: string })

      const { data: el } = await supabase
        .from("external_profile_links")
        .select("*")
        .eq("mentor_id", mp.user_id)
        .order("display_order")
      setLinks((el || []) as LinkType[])
      setLoading(false)

      // Track profile view (deduplicated server-side by RLS)
      if (mp.user_id) {
        const viewerId = (await supabase.auth.getUser()).data.user?.id || null
        await supabase.from("profile_views").insert({
          mentor_id: mp.user_id,
          viewer_id: viewerId,
        })
      }
    }
    load()
  }, [username])

  if (loading) {
    return (
      <PageLayout>
        <div className="space-y-6 max-w-4xl mx-auto">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-6">
            <Skeleton className="h-[120px] w-[120px] rounded-full" />
            <div className="space-y-3 flex-1">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-5 w-96" />
              <Skeleton className="h-5 w-48" />
            </div>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (notFound || !mentor) {
    return (
      <PageLayout>
        <EmptyState
          icon={BookOpen}
          heading="Mentor not found"
          description="This mentor profile doesn't exist or has been removed."
          actionLabel="Browse mentors"
          onAction={() => window.location.href = "/"}
        />
      </PageLayout>
    )
  }

  const fullName = mentorProfile?.full_name || "Mentor"
  const initials = fullName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
  const memberSince = new Date(mentor.created_at).getFullYear()

  // Shared experience badge logic
  const showSharedExperience = (() => {
    if (!user || !authProfile) return false
    const menteeTypes = authProfile.disability_types
    const menteeVis = authProfile.disability_visibility
    const mentorTypes = mentorProfile?.disability_types
    const mentorVis = mentorProfile?.disability_visibility
    if (!menteeTypes || !mentorTypes) return false
    if (menteeVis === "private" || mentorVis !== "public") return false
    return menteeTypes.some((t: string) => mentorTypes.includes(t))
  })()

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto">
        {/* SEO */}
        <title>{`${fullName} — AbleBridge Mentor`}</title>
        <meta name="description" content={`${mentor.headline || ""} ${(mentor.bio || "").slice(0, 100)}`} />

        {/* Back */}
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground min-h-[44px] mb-4">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to mentors
        </Link>

        {/* Hero */}
        <header className="flex flex-col sm:flex-row items-start gap-6 mb-8">
          <Avatar size="2xl">
            {mentor.avatar_url ? (
              <AvatarImage src={mentor.avatar_url} alt={`${fullName} — AbleBridge mentor`} />
            ) : null}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground">{fullName}</h1>
              {mentor.verified && (
                <Badge variant="default" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Verified Mentor
                </Badge>
              )}
              {showSharedExperience && (
                <Badge variant="outline" className="gap-1 border-primary text-primary" title="This mentor has shared a similar disability experience">
                  <Heart className="h-3 w-3" aria-hidden="true" /> Shared experience
                </Badge>
              )}
            </div>
            {mentor.headline && <p className="text-muted-foreground">{mentor.headline}</p>}
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
              {mentor.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {mentor.location}
                </span>
              )}
              {mentor.timezone && (
                <span className="flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" /> {mentor.timezone.replace(/_/g, " ")}
                </span>
              )}
              {mentor.languages && mentor.languages.length > 0 && (
                <span className="flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> {mentor.languages.join(", ")}
                </span>
              )}
              {mentor.response_time && (
                <Badge variant="outline" className="text-xs">
                  <Clock className="h-3 w-3 mr-1" aria-hidden="true" />
                  {RESPONSE_LABELS[mentor.response_time] || mentor.response_time}
                </Badge>
              )}
            </div>
            {/* External links */}
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {links.map((link) => (
                  <a
                    key={link.id || link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm text-foreground hover:bg-secondary transition-colors min-h-[44px]"
                    aria-label={`View ${fullName}'s ${link.platform} profile (opens in new tab)`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    {link.platform}
                  </a>
                ))}
              </div>
            )}
          </div>
        </header>

        {/* Stats bar */}
        <div className="flex flex-wrap gap-6 mb-8 p-4 rounded-xl bg-muted text-sm">
          <div className="text-center">
            <p className="font-bold text-foreground">{mentor.total_sessions}</p>
            <p className="text-muted-foreground">Sessions</p>
          </div>
          {mentor.average_rating && (
            <div className="text-center">
              <p className="font-bold text-foreground flex items-center gap-1">
                <Star className="h-4 w-4 text-warning" aria-hidden="true" />
                {mentor.average_rating.toFixed(1)}
              </p>
              <p className="text-muted-foreground">Avg rating</p>
            </div>
          )}
          <div className="text-center">
            <p className="font-bold text-foreground">{memberSince}</p>
            <p className="text-muted-foreground">Member since</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="about">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="about">About</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
          </TabsList>

          <TabsContent value="about" className="space-y-8 mt-6">
            {/* Community statement */}
            {mentor.community_statement && (
              <div className="rounded-xl bg-secondary p-5 border border-border">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-foreground mb-1">Community connection</p>
                    <p className="text-sm text-foreground">{mentor.community_statement}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Bio */}
            {mentor.bio && (
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-3">About</h2>
                <p className="text-foreground whitespace-pre-wrap">{mentor.bio}</p>
              </div>
            )}

            {/* Work experience */}
            {mentor.work_experience.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-3">Experience</h2>
                <div className="space-y-4">
                  {mentor.work_experience.map((exp, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <Briefcase className="h-4 w-4 text-muted-foreground mt-1 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-foreground">{exp.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {exp.company} · {exp.start_year}–{exp.end_year || "Present"}
                        </p>
                        {exp.description && <p className="text-sm text-foreground mt-1">{exp.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Accessibility offerings */}
            {mentor.accessibility_offerings && mentor.accessibility_offerings.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-3">Accessibility offerings</h2>
                <ul className="space-y-2">
                  {mentor.accessibility_offerings.map((offering) => (
                    <li key={offering} className="flex items-center gap-2 text-sm text-foreground">
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
                      {offering}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </TabsContent>

          <TabsContent value="services" className="mt-6">
            <ServiceCards mentorId={mentor.user_id} mentorName={fullName} mentorAvatar={mentor.avatar_url} />
          </TabsContent>

          <TabsContent value="reviews" className="mt-6">
            <ReviewsTab mentorId={mentor.user_id} mentorName={fullName} />
          </TabsContent>
        </Tabs>

        {/* Sticky CTA on mobile */}
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4 lg:hidden z-40">
          <Button variant="primary" className="w-full" size="lg">
            Book a session with {fullName.split(" ")[0]}
          </Button>
        </div>
      </div>
    </PageLayout>
  )
}
