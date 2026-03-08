import * as React from "react"
import { useNavigate } from "react-router-dom"
import { PartyPopper } from "lucide-react"
import { Button } from "@/components/ui/button"

interface MenteeStep4Props {
  onComplete: () => Promise<void>
  saving: boolean
  userName: string
}

export function MenteeStep4({ onComplete, saving, userName }: MenteeStep4Props) {
  const navigate = useNavigate()
  const firstName = userName?.split(" ")[0] || "there"

  const handleComplete = async () => {
    await onComplete()
    navigate("/", { replace: true })
  }

  return (
    <div className="py-12 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-secondary mx-auto mb-6">
        <PartyPopper className="h-10 w-10 text-primary" aria-hidden="true" />
      </div>
      <h2 className="text-3xl font-extrabold text-foreground mb-2">
        You're all set, {firstName}! 🎉
      </h2>
      <p className="text-lg text-muted-foreground mb-10">
        Your account is ready. Start exploring mentors who understand your journey.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Button variant="primary" size="lg" onClick={handleComplete} loading={saving}>
          Find My Mentor
        </Button>
      </div>
    </div>
  )
}
