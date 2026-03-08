import * as React from "react"
import { StepHeader, StepNavigation, SelectableTag, type OnboardingStepProps } from "./OnboardingShared"

const areas = [
  { emoji: "💻", label: "Technology & Engineering" },
  { emoji: "🎨", label: "Design & UX" },
  { emoji: "📣", label: "Marketing" },
  { emoji: "💰", label: "Finance & Accounting" },
  { emoji: "👥", label: "HR & People" },
  { emoji: "⚙️", label: "Operations" },
  { emoji: "🏥", label: "Healthcare" },
  { emoji: "🎓", label: "Education" },
  { emoji: "⚖️", label: "Law & Compliance" },
  { emoji: "🎭", label: "Creative Arts" },
  { emoji: "🏢", label: "Non-profit" },
  { emoji: "🏛️", label: "Government" },
  { emoji: "🚀", label: "Entrepreneurship" },
  { emoji: "📊", label: "Data & Analytics" },
  { emoji: "📱", label: "Product Management" },
]

export function MentorStep2({ data, updateData, onNext, onBack, onSkip, saveStep }: OnboardingStepProps) {
  const selected = (data.expertiseAreas as string[]) || []

  const toggle = (label: string) => {
    const next = selected.includes(label)
      ? selected.filter((a) => a !== label)
      : [...selected, label]
    updateData({ expertiseAreas: next })
  }

  const handleNext = async () => {
    await saveStep(2, { expertiseAreas: selected })
    onNext()
  }

  return (
    <div>
      <StepHeader heading="What can you help mentees with?" showSkip onSkip={onSkip} />
      <div className="flex flex-wrap gap-3" role="group" aria-label="Expertise areas">
        {areas.map((a) => (
          <SelectableTag
            key={a.label}
            label={a.label}
            emoji={a.emoji}
            selected={selected.includes(a.label)}
            onClick={() => toggle(a.label)}
          />
        ))}
      </div>
      <StepNavigation onBack={onBack} onNext={handleNext} nextDisabled={selected.length === 0} />
    </div>
  )
}
