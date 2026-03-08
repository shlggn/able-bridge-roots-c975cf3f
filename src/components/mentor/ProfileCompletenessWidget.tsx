import * as React from "react"
import { Check, Circle } from "lucide-react"
import type { MentorProfileData, ExternalLink } from "@/hooks/useMentorProfile"

interface Props {
  profile: MentorProfileData
  links: ExternalLink[]
}

const items = [
  { key: "avatar_url", label: "Profile photo", weight: 15 },
  { key: "headline", label: "Professional headline", weight: 10 },
  { key: "bio", label: "Bio", weight: 15 },
  { key: "community_statement", label: "Community connection statement", weight: 20 },
  { key: "work_experience", label: "Work experience", weight: 15 },
  { key: "links", label: "External profile link", weight: 10 },
  { key: "timezone", label: "Timezone", weight: 5 },
  { key: "languages", label: "Languages", weight: 10 },
] as const

function isComplete(profile: MentorProfileData, links: ExternalLink[], key: string): boolean {
  switch (key) {
    case "avatar_url": return !!profile.avatar_url
    case "headline": return !!profile.headline
    case "bio": return !!profile.bio
    case "community_statement": return !!profile.community_statement
    case "work_experience": return Array.isArray(profile.work_experience) && profile.work_experience.length > 0
    case "links": return links.length > 0
    case "timezone": return !!profile.timezone
    case "languages": return Array.isArray(profile.languages) && profile.languages.length > 0
    default: return false
  }
}

export function ProfileCompletenessWidget({ profile, links }: Props) {
  const score = items.reduce((acc, item) => acc + (isComplete(profile, links, item.key) ? item.weight : 0), 0)
  const missingItems = items.filter((item) => !isComplete(profile, links, item.key))

  let message = ""
  if (score <= 40) message = "A strong profile gets 3× more bookings. Let's build it up!"
  else if (score <= 70) message = "Looking good! A few more details and you'll stand out."
  else if (score < 100) {
    const first = missingItems[0]
    message = first ? `Almost there! Add your ${first.label.toLowerCase()} to complete your profile.` : "Almost there!"
  } else message = "🌟 Perfect profile! You're showing up at your best."

  const circumference = 2 * Math.PI * 40
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative" aria-label={`Profile strength: ${score}%`}>
          <svg width="96" height="96" viewBox="0 0 96 96" className="transform -rotate-90">
            <circle cx="48" cy="48" r="40" fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
            <circle
              cx="48" cy="48" r="40" fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="6" strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-500"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-foreground">
            {score}%
          </span>
        </div>
        <div>
          <p className="font-semibold text-foreground">Profile strength</p>
          <p className="text-sm text-muted-foreground mt-1">{message}</p>
        </div>
      </div>
      <ul className="space-y-2" aria-label="Profile checklist">
        {items.map((item) => {
          const done = isComplete(profile, links, item.key)
          return (
            <li key={item.key} className="flex items-center gap-2 text-sm">
              {done ? (
                <Check className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
              )}
              <span className={done ? "text-muted-foreground line-through" : "text-foreground"}>
                {item.label}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
