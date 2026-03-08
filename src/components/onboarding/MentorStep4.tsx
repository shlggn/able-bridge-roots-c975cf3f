import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Rocket } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StepHeader, RadioCard, StepNavigation } from "./OnboardingShared"

const styles = [
  { emoji: "📋", id: "structured", title: "Structured", description: "I follow an agenda and plan each session" },
  { emoji: "🌊", id: "flexible", title: "Flexible", description: "I go where the conversation takes us" },
  { emoji: "🔀", id: "mixed", title: "Mix of both", description: "I adapt to what the mentee needs" },
]

const prefs = [
  { emoji: "🌐", id: "any", title: "I'm open to mentoring any mentees", description: "" },
  { emoji: "💜", id: "similar", title: "I prefer mentees with a similar disability background", description: "" },
  { emoji: "👤", id: "case-by-case", title: "I'll decide case by case", description: "" },
]

interface MentorStep4Props {
  onComplete: () => Promise<void>
  saving: boolean
}

export function MentorStep4({ onComplete, saving }: MentorStep4Props) {
  const navigate = useNavigate()
  const [style, setStyle] = React.useState("")
  const [pref, setPref] = React.useState("")
  const [showComplete, setShowComplete] = React.useState(false)

  if (showComplete) {
    return (
      <div className="py-12 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary mx-auto mb-6">
          <Rocket className="h-10 w-10 text-primary" aria-hidden="true" />
        </div>
        <h2 className="text-3xl font-extrabold text-foreground mb-2">Your mentor profile is ready!</h2>
        <p className="text-lg text-muted-foreground mb-10">
          You can now start connecting with mentees in the community.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button variant="primary" size="lg" onClick={async () => { await onComplete(); navigate("/", { replace: true }) }} loading={saving}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <StepHeader heading="How do you like to mentor?" />

      <div className="mb-8">
        <p className="text-sm font-medium text-foreground mb-3">Session style</p>
        <div className="space-y-3" role="radiogroup" aria-label="Session style">
          {styles.map((s) => (
            <RadioCard
              key={s.id}
              title={s.title}
              description={s.description}
              selected={style === s.id}
              onClick={() => setStyle(s.id)}
              icon={<span className="text-2xl" aria-hidden="true">{s.emoji}</span>}
            />
          ))}
        </div>
      </div>

      <div className="mb-4">
        <p className="text-sm font-medium text-foreground mb-3">Mentee preference</p>
        <div className="space-y-3" role="radiogroup" aria-label="Mentee preference">
          {prefs.map((p) => (
            <RadioCard
              key={p.id}
              title={p.title}
              description={p.description}
              selected={pref === p.id}
              onClick={() => setPref(p.id)}
              icon={<span className="text-2xl" aria-hidden="true">{p.emoji}</span>}
            />
          ))}
        </div>
      </div>

      <StepNavigation
        onNext={() => setShowComplete(true)}
        nextLabel="Complete"
        nextDisabled={!style || !pref}
      />
    </div>
  )
}
