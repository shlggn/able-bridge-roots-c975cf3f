import * as React from "react"
import { ChevronDown, X } from "lucide-react"

interface FilterChip {
  id: string
  label: string
  emoji?: string
}

const ROW1: FilterChip[] = [
  { id: "all", label: "All" },
  { id: "free", label: "Free sessions" },
  { id: "resume_review", label: "Resume Review", emoji: "📄" },
  { id: "mock_interview", label: "Interview Prep", emoji: "🎤" },
  { id: "video_chat", label: "Career Chat", emoji: "💬" },
  { id: "job_search", label: "Job Search", emoji: "🗺️" },
  { id: "linkedin_review", label: "LinkedIn Review", emoji: "🔗" },
]

const ROW2: FilterChip[] = [
  { id: "tech", label: "Tech", emoji: "💻" },
  { id: "design", label: "Design", emoji: "🎨" },
  { id: "marketing", label: "Marketing", emoji: "📣" },
  { id: "finance", label: "Finance", emoji: "💰" },
  { id: "hr", label: "HR", emoji: "👥" },
  { id: "healthcare", label: "Healthcare", emoji: "🏥" },
  { id: "creative", label: "Creative", emoji: "🎭" },
  { id: "verified", label: "Verified mentors only", emoji: "✓" },
]

interface Props {
  active: string[]
  onChange: (filters: string[]) => void
  showSharedExperience?: boolean
}

export function FilterChips({ active, onChange, showSharedExperience }: Props) {
  const [expanded, setExpanded] = React.useState(false)

  const toggle = (id: string) => {
    if (id === "all") {
      onChange([])
      return
    }
    if (active.includes(id)) {
      onChange(active.filter(f => f !== id))
    } else {
      onChange([...active, id])
    }
  }

  const row2WithOptional = showSharedExperience
    ? [...ROW2, { id: "shared_experience", label: "Shared experience", emoji: "💜" }]
    : ROW2

  return (
    <div className="space-y-3">
      {/* Row 1 */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        role="group"
        aria-label="Filter mentors"
      >
        {ROW1.map(chip => {
          const isAll = chip.id === "all"
          const selected = isAll ? active.length === 0 : active.includes(chip.id)
          return (
            <button
              key={chip.id}
              type="button"
              role="checkbox"
              aria-checked={selected}
              onClick={() => toggle(chip.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap min-h-[44px] transition-colors ${
                selected
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-secondary"
              }`}
            >
              {chip.emoji && <span aria-hidden="true">{chip.emoji}</span>}
              {chip.label}
            </button>
          )
        })}
        <button
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1 rounded-full border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary whitespace-nowrap min-h-[44px] transition-colors"
          aria-expanded={expanded}
        >
          More filters <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {/* Row 2 (expanded) */}
      {expanded && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide" role="group" aria-label="Additional filters">
          {row2WithOptional.map(chip => {
            const selected = active.includes(chip.id)
            return (
              <button
                key={chip.id}
                type="button"
                role="checkbox"
                aria-checked={selected}
                onClick={() => toggle(chip.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap min-h-[44px] transition-colors ${
                  selected
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border hover:bg-secondary"
                }`}
              >
                {chip.emoji && <span aria-hidden="true">{chip.emoji}</span>}
                {chip.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Active filters */}
      {active.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center">
          {active.map(f => {
            const chip = [...ROW1, ...row2WithOptional].find(c => c.id === f)
            if (!chip) return null
            return (
              <span key={f} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-sm px-3 py-1">
                {chip.label}
                <button
                  onClick={() => toggle(f)}
                  className="hover:text-destructive min-w-[20px] min-h-[20px] flex items-center justify-center"
                  aria-label={`Remove ${chip.label} filter`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )
          })}
          <button
            onClick={() => onChange([])}
            className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] px-2"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  )
}
