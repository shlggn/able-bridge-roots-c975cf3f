import * as React from "react"
import { Link } from "react-router-dom"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Heart, CheckCircle2, Star } from "lucide-react"
import type { MentorCardData } from "@/hooks/useDiscover"

interface Props {
  mentor: MentorCardData
  isSaved: boolean
  onToggleSave: (id: string) => void
  showSharedExperience?: boolean
}

export function MentorCard({ mentor, isSaved, onToggleSave, showSharedExperience }: Props) {
  const initials = (mentor.full_name || "M")
    .split(" ")
    .map(w => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  const expertise = mentor.expertise_areas || []
  const showMax = 3
  const extraCount = expertise.length - showMax

  return (
    <article className="rounded-xl border border-border bg-card p-5 flex flex-col relative hover:shadow-md hover:border-primary/20 transition-all group">
      {/* Save button */}
      <button
        onClick={() => onToggleSave(mentor.user_id)}
        className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary transition-colors min-h-[44px] min-w-[44px]"
        aria-label={isSaved ? `Unsave ${mentor.full_name}` : `Save ${mentor.full_name}`}
      >
        <Heart
          className={`h-5 w-5 transition-colors ${isSaved ? "fill-destructive text-destructive" : "text-muted-foreground"}`}
          aria-hidden="true"
        />
      </button>

      {/* Avatar */}
      <div className="flex justify-center mb-3">
        <div className="relative">
          <Avatar size="xl">
            {mentor.avatar_url ? (
              <AvatarImage src={mentor.avatar_url} alt={`${mentor.full_name || "Mentor"} — AbleBridge mentor`} />
            ) : null}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          {mentor.verified && (
            <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground" title="Verified Mentor">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>

      {/* Shared Experience */}
      {showSharedExperience && (
        <div className="flex justify-center mb-2">
          <Badge variant="outline" className="gap-1 border-primary text-primary text-xs">
            💜 Shared experience
          </Badge>
        </div>
      )}

      {/* Name */}
      <h3 className="font-semibold text-foreground text-center truncate">{mentor.full_name || "Mentor"}</h3>

      {/* Headline */}
      {mentor.headline && (
        <p className="text-sm text-muted-foreground text-center mt-1 line-clamp-2">{mentor.headline}</p>
      )}

      {/* Expertise tags */}
      {expertise.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 mt-3">
          {expertise.slice(0, showMax).map(tag => (
            <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
          ))}
          {extraCount > 0 && (
            <Badge variant="outline" className="text-xs text-muted-foreground">+{extraCount} more</Badge>
          )}
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-border my-4" />

      {/* Service preview */}
      <div className="text-center text-sm mb-2">
        {mentor.has_free_service ? (
          <span className="text-success font-medium">✓ Free intro available</span>
        ) : mentor.lowest_price !== null && mentor.lowest_price !== undefined ? (
          <span className="text-primary font-medium">From ${mentor.lowest_price}</span>
        ) : (
          <span className="text-muted-foreground">Not currently taking bookings</span>
        )}
      </div>

      {/* Rating */}
      <div className="text-center text-sm text-muted-foreground mb-4">
        {mentor.review_count > 0 ? (
          <span className="flex items-center justify-center gap-1">
            <Star className="h-4 w-4 text-warning fill-warning" aria-hidden="true" />
            {mentor.average_rating?.toFixed(1)} · {mentor.review_count} review{mentor.review_count !== 1 ? "s" : ""}
          </span>
        ) : (
          <Badge variant="outline" className="text-xs">New mentor</Badge>
        )}
      </div>

      {/* CTA */}
      <Link to={`/mentor/${mentor.username}`} className="mt-auto">
        <Button variant="primary" className="w-full">View Profile</Button>
      </Link>
    </article>
  )
}

export function MentorCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex justify-center">
        <Skeleton className="h-20 w-20 rounded-full" />
      </div>
      <Skeleton className="h-5 w-32 mx-auto" />
      <Skeleton className="h-4 w-48 mx-auto" />
      <div className="flex justify-center gap-1.5">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-px w-full" />
      <Skeleton className="h-4 w-28 mx-auto" />
      <Skeleton className="h-4 w-24 mx-auto" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  )
}
