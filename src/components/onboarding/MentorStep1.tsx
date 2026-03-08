import * as React from "react"
import { StepHeader, StepNavigation, type OnboardingStepProps } from "./OnboardingShared"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/AuthContext"

const yearsOptions = ["1–2", "3–5", "6–10", "10–15", "15+", "Prefer not to say"]

export function MentorStep1({ data, updateData, onNext, onBack, saveStep }: OnboardingStepProps) {
  const { profile } = useAuth()
  const fullName = (data.fullName as string) ?? profile?.full_name ?? ""
  const headline = (data.professionalHeadline as string) || ""
  const jobTitle = (data.jobTitle as string) || ""
  const company = (data.company as string) || ""
  const years = (data.yearsExperience as string) || ""

  const handleNext = async () => {
    await saveStep(1, { fullName, professionalHeadline: headline, jobTitle, company, yearsExperience: years })
    onNext()
  }

  return (
    <div>
      <StepHeader heading="Let's set up your mentor profile" />
      <div className="space-y-5 max-w-lg">
        <Input
          label="Full name"
          value={fullName}
          onChange={(e) => updateData({ fullName: e.target.value })}
          required
        />
        <Input
          label="Professional headline"
          value={headline}
          onChange={(e) => updateData({ professionalHeadline: e.target.value })}
          maxLength={120}
          showCount
          helperText='e.g. Senior Engineer at Google · Disability advocate'
        />
        <Input
          label="Current job title"
          value={jobTitle}
          onChange={(e) => updateData({ jobTitle: e.target.value })}
        />
        <Input
          label="Current company / organisation"
          value={company}
          onChange={(e) => updateData({ company: e.target.value })}
        />
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Years of professional experience</label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Years of experience">
            {yearsOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={years === opt}
                onClick={() => updateData({ yearsExperience: opt })}
                className={`rounded-lg border px-4 py-2 text-sm min-h-[44px] transition-colors ${
                  years === opt
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-secondary"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>
      <StepNavigation onBack={onBack} onNext={handleNext} />
    </div>
  )
}
