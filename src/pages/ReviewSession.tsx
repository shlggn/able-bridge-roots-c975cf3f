import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { useSubmitReview } from "@/hooks/useReviews"
import { Star, CheckCircle2 } from "lucide-react"

const QUICK_TAGS = [
  "✨ Great communicator",
  "📚 Highly knowledgeable",
  "🎯 Helped me focus",
  "♿ Great disability context",
  "🔄 Would definitely rebook",
  "💡 Gave me new ideas",
  "⏰ Well prepared",
  "🤝 Encouraging and supportive",
]

export default function ReviewSession() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { submitReview, submitting } = useSubmitReview()
  const [rating, setRating] = React.useState(0)
  const [hoverRating, setHoverRating] = React.useState(0)
  const [reviewText, setReviewText] = React.useState("")
  const [selectedTags, setSelectedTags] = React.useState<string[]>([])
  const [mentorId, setMentorId] = React.useState("")
  const [mentorName, setMentorName] = React.useState("")
  const [mentorAvatar, setMentorAvatar] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [alreadyReviewed, setAlreadyReviewed] = React.useState(false)
  const [submitted, setSubmitted] = React.useState(false)

  React.useEffect(() => {
    if (!bookingId || !user) return
    async function load() {
      const { data: booking } = await supabase.from("bookings").select("mentor_id, mentee_id").eq("id", bookingId).single()
      if (!booking || booking.mentee_id !== user!.id) { navigate("/sessions"); return }
      setMentorId(booking.mentor_id)

      const { data: mp } = await supabase.from("mentor_profiles").select("avatar_url").eq("user_id", booking.mentor_id).single()
      const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", booking.mentor_id).single()
      setMentorName(prof?.full_name || "Mentor")
      setMentorAvatar(mp?.avatar_url || null)

      // Check if already reviewed
      const { data: existing } = await supabase.from("reviews").select("id").eq("booking_id", bookingId).single()
      if (existing) setAlreadyReviewed(true)
      setLoading(false)
    }
    load()
  }, [bookingId, user, navigate])

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  const handleSubmit = async () => {
    if (!bookingId || rating === 0) return
    const ok = await submitReview({
      booking_id: bookingId,
      mentor_id: mentorId,
      rating,
      review_text: reviewText || undefined,
      quick_tags: selectedTags.length > 0 ? selectedTags : undefined,
    })
    if (ok) setSubmitted(true)
  }

  if (loading) {
    return (
      <PageLayout>
        <div className="max-w-lg mx-auto animate-pulse space-y-4">
          <div className="h-20 w-20 rounded-full bg-muted mx-auto" />
          <div className="h-6 w-48 bg-muted rounded mx-auto" />
        </div>
      </PageLayout>
    )
  }

  if (submitted) {
    return (
      <PageLayout>
        <div className="max-w-lg mx-auto text-center space-y-6 py-12">
          <CheckCircle2 className="h-16 w-16 text-[hsl(var(--color-success))] mx-auto" />
          <h1 className="text-2xl font-bold text-foreground">Thank you!</h1>
          <p className="text-muted-foreground">Your review helps others in the community.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="outline" onClick={() => navigate("/discover")}>Book another session</Button>
            <Button variant="primary" onClick={() => navigate("/sessions")}>Back to sessions</Button>
          </div>
        </div>
      </PageLayout>
    )
  }

  if (alreadyReviewed) {
    return (
      <PageLayout>
        <div className="max-w-lg mx-auto text-center space-y-4 py-12">
          <h1 className="text-2xl font-bold text-foreground">Already reviewed</h1>
          <p className="text-muted-foreground">You've already left a review for this session.</p>
          <Button variant="primary" onClick={() => navigate("/sessions")}>Back to sessions</Button>
        </div>
      </PageLayout>
    )
  }

  const displayRating = hoverRating || rating
  const initials = mentorName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()

  return (
    <PageLayout>
      <div className="max-w-lg mx-auto space-y-8">
        {/* Mentor info */}
        <div className="text-center space-y-3">
          <Avatar size="xl" className="mx-auto">
            {mentorAvatar ? <AvatarImage src={mentorAvatar} alt={mentorName} /> : null}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <h1 className="text-2xl font-bold text-foreground">
            How was your session with {mentorName}?
          </h1>
        </div>

        {/* Star rating */}
        <div className="text-center">
          <div
            className="inline-flex gap-2"
            role="radiogroup"
            aria-label="Rate your session 1 to 5 stars"
          >
            {[1, 2, 3, 4, 5].map(i => (
              <button
                key={i}
                role="radio"
                aria-checked={rating === i}
                aria-label={`${i} star${i !== 1 ? "s" : ""}`}
                className="focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                onMouseEnter={() => setHoverRating(i)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(i)}
              >
                <Star
                  className={`h-16 w-16 transition-colors ${
                    i <= displayRating
                      ? "text-[hsl(var(--color-warning))] fill-current"
                      : "text-muted-foreground/30"
                  }`}
                />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <p className="text-sm text-muted-foreground mt-2" aria-live="polite">
              {rating} out of 5 stars selected
            </p>
          )}
        </div>

        {/* Written review */}
        <div>
          <label className="text-sm font-medium text-foreground">
            Tell others about your experience (optional)
          </label>
          <Textarea
            value={reviewText}
            onChange={e => setReviewText(e.target.value)}
            placeholder={`What was most valuable? What would you recommend to others?\nWhat did ${mentorName} help you with?`}
            className="mt-2 min-h-[100px]"
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground text-right mt-1">{reviewText.length}/500</p>
        </div>

        {/* Quick tags */}
        <div>
          <p className="text-sm font-medium text-foreground mb-2">What stood out? (optional)</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_TAGS.map(tag => (
              <Badge
                key={tag}
                variant={selectedTags.includes(tag) ? "default" : "outline"}
                className="cursor-pointer min-h-[36px] px-3"
                onClick={() => toggleTag(tag)}
                role="checkbox"
                aria-checked={selectedTags.includes(tag)}
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        {/* Submit */}
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={rating === 0 || submitting}
          onClick={handleSubmit}
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </Button>
      </div>
    </PageLayout>
  )
}
