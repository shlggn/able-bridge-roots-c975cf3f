import * as React from "react"
import { useReviews, useSubmitReview } from "@/hooks/useReviews"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Star, Flag, MessageSquare } from "lucide-react"
import { EmptyState } from "@/components/EmptyState"
import { formatDistanceToNow } from "date-fns"

function StarDisplay({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={i <= rating ? "text-[hsl(var(--color-warning))] fill-current" : "text-muted-foreground/30"}
          style={{ width: size, height: size }}
        />
      ))}
    </div>
  )
}

function RatingBreakdown({ reviews }: { reviews: { rating: number }[] }) {
  const total = reviews.length
  const counts = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
  }))

  return (
    <div className="space-y-1.5 w-full max-w-xs">
      {counts.map(({ star, count }) => {
        const pct = total > 0 ? (count / total) * 100 : 0
        return (
          <div key={star} className="flex items-center gap-2 text-sm">
            <span className="w-8 text-right text-muted-foreground">{star} ★</span>
            <Progress value={pct} className="h-2 flex-1" />
            <span className="w-8 text-muted-foreground">{count}</span>
          </div>
        )
      })}
    </div>
  )
}

interface ReviewsTabProps {
  mentorId: string
  mentorName: string
}

export function ReviewsTab({ mentorId, mentorName }: ReviewsTabProps) {
  const { reviews, loading, stats, refetch } = useReviews(mentorId)
  const { user, profile } = useAuth()
  const { submitMentorReply } = useSubmitReview()
  const isMentor = user?.id === mentorId
  const [replyingTo, setReplyingTo] = React.useState<string | null>(null)
  const [replyText, setReplyText] = React.useState("")
  const [sortBy, setSortBy] = React.useState<"recent" | "highest" | "lowest">("recent")
  const [visibleCount, setVisibleCount] = React.useState(5)

  const sorted = React.useMemo(() => {
    const copy = [...reviews]
    if (sortBy === "highest") copy.sort((a, b) => b.rating - a.rating)
    else if (sortBy === "lowest") copy.sort((a, b) => a.rating - b.rating)
    return copy
  }, [reviews, sortBy])

  const handleReply = async (reviewId: string) => {
    if (!replyText.trim()) return
    const ok = await submitMentorReply(reviewId, replyText.trim())
    if (ok) { setReplyingTo(null); setReplyText(""); refetch() }
  }

  if (loading) return <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />)}</div>

  if (reviews.length === 0) {
    return <EmptyState icon={Star} heading="No reviews yet" description={`Be the first to book with ${mentorName}.`} />
  }

  return (
    <div className="space-y-6">
      {/* Rating Summary */}
      <div className="rounded-xl border border-border bg-card p-5 flex flex-col sm:flex-row items-center gap-6">
        <div className="text-center shrink-0">
          <p className="text-4xl font-bold text-foreground">{stats.average.toFixed(1)}</p>
          <StarDisplay rating={Math.round(stats.average)} size={20} />
          <p className="text-sm text-muted-foreground mt-1">{stats.count} review{stats.count !== 1 ? "s" : ""}</p>
        </div>
        <RatingBreakdown reviews={reviews} />
      </div>

      {/* Sort */}
      <div className="flex gap-2">
        {(["recent", "highest", "lowest"] as const).map(s => (
          <Button key={s} variant={sortBy === s ? "secondary" : "ghost"} size="sm" onClick={() => setSortBy(s)}>
            {s === "recent" ? "Most recent" : s === "highest" ? "Highest rated" : "Lowest rated"}
          </Button>
        ))}
      </div>

      {/* Reviews */}
      {sorted.slice(0, visibleCount).map(review => (
        <article key={review.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-secondary-foreground">
                {review.mentee_initial}
              </div>
              <span className="text-sm text-foreground font-medium">Mentee {review.mentee_initial}.</span>
              <StarDisplay rating={review.rating} size={14} />
            </div>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(review.created_at), { addSuffix: true })}
            </span>
          </div>

          {review.quick_tags && review.quick_tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {review.quick_tags.map(tag => <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>)}
            </div>
          )}

          {review.review_text && <p className="text-sm text-foreground">{review.review_text}</p>}

          {/* Mentor reply */}
          {review.mentor_reply && (
            <div className="ml-6 pl-4 border-l-2 border-border">
              <p className="text-xs font-medium text-muted-foreground mb-1">Mentor replied:</p>
              <p className="text-sm text-foreground">{review.mentor_reply}</p>
            </div>
          )}

          {/* Mentor actions */}
          {isMentor && !review.mentor_reply && (
            replyingTo === review.id ? (
              <div className="ml-6 space-y-2">
                <Textarea
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder="Write your reply..."
                  className="min-h-[60px]"
                  maxLength={500}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleReply(review.id)}>Submit Reply</Button>
                  <Button size="sm" variant="ghost" onClick={() => setReplyingTo(null)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setReplyingTo(review.id)}>
                  <MessageSquare className="h-3.5 w-3.5 mr-1" /> Reply
                </Button>
              </div>
            )
          )}
        </article>
      ))}

      {visibleCount < sorted.length && (
        <Button variant="outline" className="w-full" onClick={() => setVisibleCount(v => v + 5)}>
          Load more reviews
        </Button>
      )}
    </div>
  )
}
