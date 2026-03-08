import * as React from "react"

export interface OnboardingStepProps {
  data: Record<string, unknown>
  updateData: (patch: Record<string, unknown>) => void
  onNext: () => void
  onBack: () => void
  onSkip: () => void
  saveStep: (step: number, response: Record<string, unknown>) => Promise<void>
}

export interface StepHeaderProps {
  heading: string
  subheading?: string
  showSkip?: boolean
  onSkip?: () => void
}

export function StepHeader({ heading, subheading, showSkip, onSkip }: StepHeaderProps) {
  return (
    <div className="mb-8">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{heading}</h2>
          {subheading && <p className="text-muted-foreground mt-1">{subheading}</p>}
        </div>
        {showSkip && onSkip && (
          <button onClick={onSkip} className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] px-3">
            Skip
          </button>
        )}
      </div>
    </div>
  )
}

export function StepNavigation({ onBack, onNext, nextLabel = "Continue", nextDisabled = false }: {
  onBack?: () => void
  onNext: () => void
  nextLabel?: string
  nextDisabled?: boolean
}) {
  return (
    <div className="flex justify-between mt-8">
      {onBack ? (
        <button onClick={onBack} className="text-sm text-muted-foreground hover:text-foreground min-h-[44px] px-4">
          ← Back
        </button>
      ) : <div />}
      <button
        onClick={onNext}
        disabled={nextDisabled}
        className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-6 h-11 text-sm font-medium hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] transition-colors"
      >
        {nextLabel}
      </button>
    </div>
  )
}

export function SelectableTag({ label, selected, onClick, emoji }: {
  label: string; selected: boolean; onClick: () => void; emoji?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="checkbox"
      aria-checked={selected}
      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-colors min-h-[44px] ${
        selected
          ? "bg-primary text-primary-foreground border-primary"
          : "bg-card text-foreground border-border hover:bg-secondary"
      }`}
    >
      {emoji && <span aria-hidden="true">{emoji}</span>}
      {label}
    </button>
  )
}

export function RadioCard({ title, description, selected, onClick, icon }: {
  title: string; description: string; selected: boolean; onClick: () => void; icon?: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="radio"
      aria-checked={selected}
      className={`w-full text-left rounded-xl border-2 p-5 transition-all min-h-[44px] ${
        selected
          ? "border-primary bg-primary/5 shadow-md"
          : "border-border bg-card hover:border-primary/30"
      }`}
    >
      <div className="flex items-start gap-3">
        {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
        <div>
          <p className="font-semibold text-foreground">{title}</p>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
      </div>
    </button>
  )
}
