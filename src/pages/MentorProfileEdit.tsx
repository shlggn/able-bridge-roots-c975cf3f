import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { TagInput } from "@/components/TagInput"
import { SaveIndicator } from "@/components/mentor/SaveIndicator"
import { AvatarUpload } from "@/components/mentor/AvatarUpload"
import { WorkExperienceEditor } from "@/components/mentor/WorkExperienceEditor"
import { ExternalLinksEditor } from "@/components/mentor/ExternalLinksEditor"
import { ProfileCompletenessWidget } from "@/components/mentor/ProfileCompletenessWidget"
import { useMentorProfile } from "@/hooks/useMentorProfile"
import { useAuth } from "@/contexts/AuthContext"
import { Skeleton } from "@/components/ui/skeleton"
import { Lock } from "lucide-react"

const TIMEZONE_OPTIONS = [
  { group: "Americas", zones: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Sao_Paulo", "America/Toronto"] },
  { group: "Europe", zones: ["Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Rome", "Europe/Amsterdam"] },
  { group: "Asia/Pacific", zones: ["Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Asia/Shanghai", "Australia/Sydney", "Pacific/Auckland"] },
  { group: "Africa/Middle East", zones: ["Africa/Cairo", "Africa/Lagos", "Asia/Dubai", "Africa/Nairobi", "Africa/Johannesburg"] },
]

const LANGUAGE_SUGGESTIONS = [
  "English", "Spanish", "French", "German", "Portuguese", "Mandarin", "Hindi",
  "Arabic", "Japanese", "Korean", "Italian", "Dutch", "Polish", "Russian",
  "British Sign Language (BSL)", "American Sign Language (ASL)",
]

const DISABILITY_SUGGESTIONS = [
  "Physical / mobility", "Visual / low vision / blind", "Deaf / hard of hearing",
  "Neurodivergent (ADHD, autism, dyslexia, etc.)", "Mental health condition",
  "Chronic illness / chronic pain", "Multiple disabilities", "Prefer not to say",
]

const ACCESSIBILITY_OPTIONS = [
  "Live captions on video calls",
  "Sign language (BSL / ASL / other — specify in bio)",
  "Written session summaries after each session",
  "Flexible or short-notice scheduling",
  "Asynchronous options (email/document review)",
  "Extra preparation time and detailed agendas shared in advance",
]

const RESPONSE_TIME_OPTIONS = [
  { value: "within_few_hours", label: "Within a few hours" },
  { value: "within_24h", label: "Within 24 hours" },
  { value: "within_48h", label: "Within 48 hours" },
  { value: "within_week", label: "Within a week" },
]

export default function MentorProfileEdit() {
  const { profile } = useAuth()
  const { data, links, loading, saveStatus, updateProfile, saveLinks, uploadAvatar, removeAvatar, checkUsernameAvailable } = useMentorProfile()
  const [usernameError, setUsernameError] = React.useState("")
  const [localLinks, setLocalLinks] = React.useState(links)

  React.useEffect(() => { setLocalLinks(links) }, [links])

  const handleUsernameChange = async (value: string) => {
    const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30)
    updateProfile({ username: sanitized })
    if (sanitized.length < 3) {
      setUsernameError("Username must be at least 3 characters")
      return
    }
    const available = await checkUsernameAvailable(sanitized)
    setUsernameError(available ? "" : "This username is already taken")
  }

  const handleLinksChange = (newLinks: typeof localLinks) => {
    setLocalLinks(newLinks)
    saveLinks(newLinks)
  }

  // Auto-detect timezone
  React.useEffect(() => {
    if (data && !data.timezone) {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone
      if (detected) updateProfile({ timezone: detected })
    }
  }, [data])

  if (loading || !data) {
    return (
      <PageLayout>
        <div className="space-y-4 max-w-3xl mx-auto">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </PageLayout>
    )
  }

  const disabilityTypes = Array.isArray((data as Record<string, unknown>)["disability_types"]) 
    ? (data as Record<string, unknown>)["disability_types"] as string[] 
    : []

  return (
    <PageLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Edit Mentor Profile</h1>
        <SaveIndicator status={saveStatus} onRetrySave={() => updateProfile({})} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Form */}
        <div className="lg:col-span-2 space-y-10">
          {/* Section 1: Photo & Identity */}
          <section className="space-y-6" aria-label="Photo & Identity">
            <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">Photo & Identity</h2>
            <AvatarUpload
              avatarUrl={data.avatar_url}
              fullName={profile?.full_name || ""}
              onUpload={uploadAvatar}
              onRemove={removeAvatar}
            />
            <Input
              label="Full name"
              required
              value={profile?.full_name || ""}
              onChange={(e) => {
                // This updates the profiles table, not mentor_profiles
              }}
              helperText="Update your name in account settings"
              disabled
            />
            <div>
              <Input
                label="Username / URL slug"
                required
                value={data.username}
                onChange={(e) => handleUsernameChange(e.target.value)}
                error={usernameError}
                helperText={!usernameError ? `Your profile URL: /mentor/${data.username}` : undefined}
              />
            </div>
            <Input
              label="Professional headline"
              value={data.headline}
              onChange={(e) => updateProfile({ headline: e.target.value })}
              maxLength={120}
              showCount
              placeholder="e.g. Product Manager at Microsoft · Disability advocate & mentor"
            />
            <Input
              label="Location (optional)"
              value={data.location}
              onChange={(e) => updateProfile({ location: e.target.value })}
              placeholder="e.g. London, UK"
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">Timezone</label>
              <select
                value={data.timezone}
                onChange={(e) => updateProfile({ timezone: e.target.value })}
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
              >
                <option value="">Select timezone</option>
                {TIMEZONE_OPTIONS.map((group) => (
                  <optgroup key={group.group} label={group.group}>
                    {group.zones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <TagInput
              label="Languages spoken"
              tags={data.languages || []}
              onChange={(languages) => updateProfile({ languages })}
              suggestions={LANGUAGE_SUGGESTIONS}
              placeholder="Type to search languages…"
            />
          </section>

          {/* Section 2: About */}
          <section className="space-y-6" aria-label="About">
            <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">About</h2>
            <Textarea
              label="Bio"
              value={data.bio}
              onChange={(e) => updateProfile({ bio: e.target.value })}
              maxLength={800}
              showCount
              placeholder="Tell mentees about your background, what you do, and what you care about."
            />
            <div>
              <Textarea
                label="Your connection to the disability community"
                value={data.community_statement}
                onChange={(e) => updateProfile({ community_statement: e.target.value })}
                maxLength={400}
                showCount
                placeholder="e.g. I've lived with multiple sclerosis since 2015 and have navigated career progression through relapse and remission."
                helperText="This is the most important trust signal for mentees. Be specific."
              />
            </div>
          </section>

          {/* Section 3: Professional Background */}
          <section className="space-y-6" aria-label="Professional Background">
            <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">Professional Background</h2>
            <WorkExperienceEditor
              entries={data.work_experience}
              onChange={(work_experience) => updateProfile({ work_experience })}
            />
          </section>

          {/* Section 4: External Links */}
          <section className="space-y-6" aria-label="External Profile Links">
            <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">External Profile Links</h2>
            <ExternalLinksEditor links={localLinks} onChange={handleLinksChange} />
          </section>

          {/* Section 5: Accessibility & Availability */}
          <section className="space-y-6" aria-label="Accessibility & Availability">
            <h2 className="text-lg font-semibold text-foreground border-b border-border pb-2">Accessibility & Availability</h2>
            <div className="space-y-3">
              <label className="block text-sm font-medium text-foreground">Accessibility accommodations I can offer</label>
              {ACCESSIBILITY_OPTIONS.map((option) => (
                <div key={option} className="flex items-center gap-3 min-h-[44px]">
                  <Checkbox
                    id={`acc-${option}`}
                    checked={(data.accessibility_offerings || []).includes(option)}
                    onCheckedChange={(checked) => {
                      const current = data.accessibility_offerings || []
                      const next = checked
                        ? [...current, option]
                        : current.filter((o) => o !== option)
                      updateProfile({ accessibility_offerings: next })
                    }}
                  />
                  <label htmlFor={`acc-${option}`} className="text-sm text-foreground cursor-pointer">{option}</label>
                </div>
              ))}
            </div>
            <Input
              label="Max active bookings per week"
              type="number"
              value={String(data.max_weekly_bookings)}
              onChange={(e) => updateProfile({ max_weekly_bookings: Math.max(1, Math.min(20, Number(e.target.value))) })}
              helperText="Once this limit is reached, your booking slots are hidden until capacity frees up"
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">Response time expectation</label>
              <select
                value={data.response_time}
                onChange={(e) => updateProfile({ response_time: e.target.value })}
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
              >
                {RESPONSE_TIME_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </section>
        </div>

        {/* Right: Sticky sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6">
            <ProfileCompletenessWidget profile={data} links={localLinks} />
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
