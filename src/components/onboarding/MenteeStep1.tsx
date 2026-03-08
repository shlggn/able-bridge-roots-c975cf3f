import * as React from "react"
import { StepHeader, StepNavigation, SelectableTag, type OnboardingStepProps } from "./OnboardingShared"

const goals = [
  { emoji: "🎯", label: "Finding a new job" },
  { emoji: "🔄", label: "Career change" },
  { emoji: "📝", label: "Resume review & improvement" },
  { emoji: "💼", label: "Interview preparation" },
  { emoji: "🔗", label: "LinkedIn profile help" },
  { emoji: "🔍", label: "Job search strategy" },
  { emoji: "🚀", label: "Starting a business or freelancing" },
  { emoji: "🧠", label: "Skill development" },
  { emoji: "♿", label: "Navigating the workplace with my disability" },
  { emoji: "💬", label: "Mental health & wellbeing at work" },
  { emoji: "🤝", label: "General mentorship & guidance" },
  { emoji: "📊", label: "Leadership & career progression" },
]

export function MenteeStep1({ data, updateData, onNext, onBack, onSkip, saveStep }: OnboardingStepProps) {
  const selected = (data.goals as string[]) || []

  const toggle = (label: string) => {
    const next = selected.includes(label)
      ? selected.filter((g) => g !== label)
      : [...selected, label]
    updateData({ goals: next })
  }

  const handleNext = async () => {
    await saveStep(1, { goals: selected })
    onNext()
  }

  return (
    <div>
      <StepHeader
        heading="What are you hoping to get from AbleBridge?"
        subheading="Select everything that applies — you can always change this later"
        showSkip
        onSkip={onSkip}
      />
      <div className="flex flex-wrap gap-3" role="group" aria-label="Goals">
        {goals.map((g) => (
          <SelectableTag
            key={g.label}
            label={g.label}
            emoji={g.emoji}
            selected={selected.includes(g.label)}
            onClick={() => toggle(g.label)}
          />
        ))}
      </div>
      <StepNavigation onBack={onBack} onNext={handleNext} nextDisabled={selected.length === 0} />
    </div>
  )
}
