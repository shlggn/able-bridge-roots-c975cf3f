import * as React from "react"
import { Compass, Star, Users, Check } from "lucide-react"

const roles = [
  {
    id: "mentee",
    icon: Compass,
    title: "I'm looking for a mentor",
    description: "Get career guidance, job search support, interview prep, and mentorship from someone who truly understands your journey",
  },
  {
    id: "mentor",
    icon: Star,
    title: "I want to be a mentor",
    description: "Share your expertise and lived experience to help others in the disability community grow in their careers",
  },
  {
    id: "both",
    icon: Users,
    title: "I want to do both",
    description: "I'm open to finding mentors for myself AND mentoring others",
  },
]

interface RoleSelectionProps {
  selectedRole: string
  onSelect: (role: string) => void
}

export function RoleSelection({ selectedRole, onSelect }: RoleSelectionProps) {
  const [selected, setSelected] = React.useState(selectedRole)

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault()
      const next = roles[(index + 1) % roles.length]
      setSelected(next.id)
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault()
      const prev = roles[(index - 1 + roles.length) % roles.length]
      setSelected(prev.id)
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault()
      setSelected(roles[index].id)
    }
  }

  return (
    <div className="py-8 text-center">
      <h1 className="text-3xl font-extrabold text-foreground mb-2">Welcome to AbleBridge</h1>
      <p className="text-lg text-muted-foreground mb-10">What brings you here?</p>

      <div className="grid md:grid-cols-3 gap-6 mb-10" role="radiogroup" aria-label="Select your role">
        {roles.map((role, i) => {
          const isSelected = selected === role.id
          return (
            <button
              key={role.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected || (!selected && i === 0) ? 0 : -1}
              onClick={() => setSelected(role.id)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              className={`relative flex flex-col items-center text-center rounded-2xl border-2 p-8 transition-all min-h-[44px] ${
                isSelected
                  ? "border-primary bg-primary/5 shadow-lg"
                  : "border-border bg-card hover:border-primary/30 hover:shadow-md"
              }`}
            >
              {isSelected && (
                <div className="absolute top-3 right-3 h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                  <Check className="h-4 w-4 text-primary-foreground" aria-hidden="true" />
                </div>
              )}
              <div className={`h-20 w-20 rounded-2xl flex items-center justify-center mb-4 ${
                isSelected ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"
              }`}>
                <role.icon className="h-10 w-10" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">{role.title}</h3>
              <p className="text-sm text-muted-foreground">{role.description}</p>
            </button>
          )
        })}
      </div>

      <button
        onClick={() => selected && onSelect(selected)}
        disabled={!selected}
        className="inline-flex items-center justify-center rounded-lg bg-primary text-primary-foreground px-10 h-[52px] text-base font-medium hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] transition-colors"
      >
        Continue
      </button>
    </div>
  )
}
