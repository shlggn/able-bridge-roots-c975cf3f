import * as React from "react"
import { StepHeader, StepNavigation, RadioCard, type OnboardingStepProps } from "./OnboardingShared"

const levels = [
  { emoji: "📚", id: "student", title: "Student or recent graduate", description: "Just starting out or recently finished education" },
  { emoji: "🌱", id: "early", title: "Early career (0–3 years)", description: "Building foundational experience" },
  { emoji: "💪", id: "mid", title: "Mid career (3–10 years)", description: "Growing expertise and responsibilities" },
  { emoji: "👑", id: "senior", title: "Senior or leadership level", description: "Leading teams or driving strategy" },
  { emoji: "🔄", id: "returner", title: "Career returner", description: "Returning after a break" },
  { emoji: "🆕", id: "newly-disabled", title: "Newly diagnosed or recently became disabled", description: "Adjusting to disability in the workplace" },
]

export function MenteeStep2({ data, updateData, onNext, onBack, onSkip, saveStep }: OnboardingStepProps) {
  const selected = (data.experienceLevel as string) || ""

  const handleNext = async () => {
    await saveStep(2, { experienceLevel: selected })
    onNext()
  }

  return (
    <div>
      <StepHeader heading="Where are you in your career journey?" showSkip onSkip={onSkip} />
      <div className="space-y-3" role="radiogroup" aria-label="Experience level">
        {levels.map((l) => (
          <RadioCard
            key={l.id}
            title={l.title}
            description={l.description}
            selected={selected === l.id}
            onClick={() => updateData({ experienceLevel: l.id })}
            icon={<span className="text-2xl" aria-hidden="true">{l.emoji}</span>}
          />
        ))}
      </div>
      <StepNavigation onBack={onBack} onNext={handleNext} nextDisabled={!selected} />
    </div>
  )
}
