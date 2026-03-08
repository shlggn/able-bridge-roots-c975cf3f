import * as React from "react"
import { StepHeader, StepNavigation, RadioCard, type OnboardingStepProps } from "./OnboardingShared"
import { Textarea } from "@/components/ui/textarea"

const connections = [
  { emoji: "♿", id: "has-disability", title: "I have a disability myself" },
  { emoji: "🏥", id: "professional", title: "I work professionally in disability" },
  { emoji: "🤝", id: "ally", title: "I'm a disability ally and advocate" },
  { emoji: "👔", id: "manager", title: "I manage people with disabilities or lead inclusion programmes" },
  { emoji: "🌍", id: "other", title: "Other — I'll describe in my profile" },
]

export function MentorStep3({ data, updateData, onNext, onBack, onSkip, saveStep }: OnboardingStepProps) {
  const selected = (data.disabilityConnection as string) || ""
  const statement = (data.disabilityStatement as string) || ""

  const handleNext = async () => {
    await saveStep(3, { disabilityConnection: selected, disabilityStatement: statement })
    onNext()
  }

  return (
    <div>
      <StepHeader
        heading="Your connection to the disability community"
        subheading="This is shown on your profile — it builds trust with mentees."
        showSkip
        onSkip={onSkip}
      />
      <div className="space-y-3 mb-6" role="radiogroup" aria-label="Disability community connection">
        {connections.map((c) => (
          <RadioCard
            key={c.id}
            title={c.title}
            description=""
            selected={selected === c.id}
            onClick={() => updateData({ disabilityConnection: c.id })}
            icon={<span className="text-2xl" aria-hidden="true">{c.emoji}</span>}
          />
        ))}
      </div>

      <Textarea
        label="Tell mentees in your own words (shown on your profile)"
        value={statement}
        onChange={(e) => updateData({ disabilityStatement: e.target.value })}
        maxLength={300}
        showCount
        placeholder="Optional — share your connection to the disability community…"
      />

      <StepNavigation onBack={onBack} onNext={handleNext} nextDisabled={!selected} />
    </div>
  )
}
