import * as React from "react"
import { Shield } from "lucide-react"
import { StepHeader, StepNavigation, type OnboardingStepProps } from "./OnboardingShared"
import { TagInput } from "@/components/TagInput"

const disabilitySuggestions = [
  "Physical / mobility",
  "Visual / low vision / blind",
  "Deaf / hard of hearing",
  "Neurodivergent (ADHD, autism, dyslexia, etc.)",
  "Mental health condition",
  "Chronic illness / chronic pain",
  "Multiple disabilities",
  "Prefer not to say",
]

const commOptions = [
  "Live captions on video calls",
  "Sign language interpreter support (BSL / ASL / other)",
  "Written summary after sessions",
  "Flexible or asynchronous options preferred",
  "Extra time and patience appreciated",
  "Low-stimulation environment preferred",
]

const visibilityOptions = [
  { id: "private", label: "Only me (private)" },
  { id: "mentors", label: "Mentors I book with" },
  { id: "public", label: "Anyone" },
]

export function MenteeStep3({ data, updateData, onNext, onBack, onSkip, saveStep }: OnboardingStepProps) {
  const disabilityTypes = (data.disabilityTypes as string[]) || []
  const communicationPrefs = (data.communicationPrefs as string[]) || []
  const visibility = (data.disabilityVisibility as string) || "private"

  const toggleComm = (opt: string) => {
    const next = communicationPrefs.includes(opt)
      ? communicationPrefs.filter((c) => c !== opt)
      : [...communicationPrefs, opt]
    updateData({ communicationPrefs: next })
  }

  const handleNext = async () => {
    await saveStep(3, { disabilityTypes, communicationPrefs, disabilityVisibility: visibility })
    onNext()
  }

  return (
    <div>
      <StepHeader
        heading="Help us match you with the right mentors"
        subheading="All of this is completely optional and private by default."
        showSkip
        onSkip={onSkip}
      />

      {/* Privacy notice */}
      <div className="flex items-start gap-3 rounded-xl bg-secondary p-4 mb-8">
        <Shield className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-sm text-foreground">
          This information is only shared with mentors you book with. It is never shown publicly and never sold.
        </p>
      </div>

      {/* Disability type */}
      <div className="mb-8">
        <TagInput
          label="Your disability type (optional)"
          tags={disabilityTypes}
          onChange={(tags) => updateData({ disabilityTypes: tags })}
          suggestions={disabilitySuggestions}
          placeholder="Type or select…"
        />
      </div>

      {/* Communication preferences */}
      <fieldset className="mb-8">
        <legend className="block text-sm font-medium text-foreground mb-3">
          Communication preferences — what helps you in sessions?
        </legend>
        <div className="space-y-2">
          {commOptions.map((opt) => {
            const checked = communicationPrefs.includes(opt)
            const id = `comm-${opt.replace(/\s/g, "-")}`
            return (
              <label key={opt} htmlFor={id} className="flex items-center gap-3 rounded-lg border border-border p-3 cursor-pointer hover:bg-secondary transition-colors min-h-[44px]">
                <input
                  type="checkbox"
                  id={id}
                  checked={checked}
                  onChange={() => toggleComm(opt)}
                  className="h-4 w-4 rounded border-border text-primary accent-primary"
                />
                <span className="text-sm text-foreground">{opt}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      {/* Visibility */}
      <fieldset className="mb-4">
        <legend className="block text-sm font-medium text-foreground mb-3">
          Who can see my disability type?
        </legend>
        <div className="flex flex-wrap gap-3" role="radiogroup">
          {visibilityOptions.map((v) => (
            <label key={v.id} className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 cursor-pointer min-h-[44px] text-sm transition-colors ${
              visibility === v.id ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:border-primary/30"
            }`}>
              <input
                type="radio"
                name="visibility"
                value={v.id}
                checked={visibility === v.id}
                onChange={() => updateData({ disabilityVisibility: v.id })}
                className="sr-only"
              />
              {v.label}
            </label>
          ))}
        </div>
      </fieldset>

      <StepNavigation onBack={onBack} onNext={handleNext} />
    </div>
  )
}
