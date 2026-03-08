import * as React from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { RoleSelection } from "@/components/onboarding/RoleSelection"
import { MenteeStep1 } from "@/components/onboarding/MenteeStep1"
import { MenteeStep2 } from "@/components/onboarding/MenteeStep2"
import { MenteeStep3 } from "@/components/onboarding/MenteeStep3"
import { MenteeStep4 } from "@/components/onboarding/MenteeStep4"
import { MentorStep1 } from "@/components/onboarding/MentorStep1"
import { MentorStep2 } from "@/components/onboarding/MentorStep2"
import { MentorStep3 } from "@/components/onboarding/MentorStep3"
import { MentorStep4 } from "@/components/onboarding/MentorStep4"

export default function Onboarding() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = React.useState(0) // 0 = role selection
  const [role, setRole] = React.useState<string>(profile?.role || "")
  const [data, setData] = React.useState<Record<string, unknown>>({})
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (profile?.onboarding_complete) {
      navigate("/", { replace: true })
    }
  }, [profile, navigate])

  const updateData = (patch: Record<string, unknown>) => {
    setData((prev) => ({ ...prev, ...patch }))
  }

  const saveRole = async (selectedRole: string) => {
    if (!user) return
    setRole(selectedRole)
    await supabase.from("profiles").update({ role: selectedRole }).eq("id", user.id)
    // Save onboarding response
    await supabase.from("onboarding_responses").insert({
      user_id: user.id,
      step: 0,
      response: { role: selectedRole },
    })
    setStep(1)
  }

  const saveStep = async (stepNum: number, response: Record<string, unknown>) => {
    if (!user) return
    await supabase.from("onboarding_responses").insert({
      user_id: user.id,
      step: stepNum,
      response: response as Record<string, string>,
    })
  }

  const completeOnboarding = async () => {
    if (!user) return
    setSaving(true)

    // Build profile update from collected data
    const profileUpdate: Record<string, unknown> = {
      onboarding_complete: true,
    }

    if (role === "mentee" || role === "both") {
      if (data.goals) profileUpdate.goals = data.goals
      if (data.experienceLevel) profileUpdate.experience_level = data.experienceLevel
      if (data.disabilityTypes) profileUpdate.disability_types = data.disabilityTypes
      if (data.disabilityVisibility) profileUpdate.disability_visibility = data.disabilityVisibility
      if (data.communicationPrefs) profileUpdate.communication_prefs = data.communicationPrefs
    }

    if (role === "mentor" || role === "both") {
      if (data.fullName) profileUpdate.full_name = data.fullName
      if (data.professionalHeadline) profileUpdate.professional_headline = data.professionalHeadline
      if (data.jobTitle) profileUpdate.job_title = data.jobTitle
      if (data.company) profileUpdate.company = data.company
      if (data.yearsExperience) profileUpdate.years_experience = data.yearsExperience
      if (data.expertiseAreas) profileUpdate.expertise_areas = data.expertiseAreas
      if (data.disabilityConnection) profileUpdate.disability_connection = data.disabilityConnection
      if (data.disabilityStatement) profileUpdate.disability_statement = data.disabilityStatement
      if (data.mentorshipStyle) profileUpdate.mentorship_style = data.mentorshipStyle
      if (data.menteePreference) profileUpdate.mentee_preference = data.menteePreference
    }

    await supabase.from("profiles").update(profileUpdate).eq("id", user.id)
    await refreshProfile()
    setSaving(false)
  }

  const totalSteps = 4
  const progressValue = step === 0 ? 0 : (step / totalSteps) * 100
  const isMentor = role === "mentor"
  const isBoth = role === "both"

  const handleNext = () => setStep((s) => s + 1)
  const handleBack = () => setStep((s) => Math.max(0, s - 1))
  const handleSkip = () => setStep((s) => s + 1)

  const renderStep = () => {
    if (step === 0) return <RoleSelection selectedRole={role} onSelect={saveRole} />

    if (isMentor) {
      switch (step) {
        case 1: return <MentorStep1 data={data} updateData={updateData} onNext={handleNext} onBack={handleBack} onSkip={handleSkip} saveStep={saveStep} />
        case 2: return <MentorStep2 data={data} updateData={updateData} onNext={handleNext} onBack={handleBack} onSkip={handleSkip} saveStep={saveStep} />
        case 3: return <MentorStep3 data={data} updateData={updateData} onNext={handleNext} onBack={handleBack} onSkip={handleSkip} saveStep={saveStep} />
        case 4: return <MentorStep4 onComplete={completeOnboarding} saving={saving} />
        default: return null
      }
    }

    // Mentee or Both (mentee flow first)
    switch (step) {
      case 1: return <MenteeStep1 data={data} updateData={updateData} onNext={handleNext} onBack={handleBack} onSkip={handleSkip} saveStep={saveStep} />
      case 2: return <MenteeStep2 data={data} updateData={updateData} onNext={handleNext} onBack={handleBack} onSkip={handleSkip} saveStep={saveStep} />
      case 3: return <MenteeStep3 data={data} updateData={updateData} onNext={handleNext} onBack={handleBack} onSkip={handleSkip} saveStep={saveStep} />
      case 4: return <MenteeStep4 onComplete={completeOnboarding} saving={saving} userName={profile?.full_name || ""} />
      default: return null
    }
  }

  return (
    <div className="min-h-screen bg-muted">
      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-card border-b">
        <div className="mx-auto max-w-3xl px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">A</div>
            <span className="font-bold text-foreground">AbleBridge</span>
          </div>
          {step > 0 && step < totalSteps + 1 && (
            <span className="text-xs text-muted-foreground">Step {step} of {totalSteps}</span>
          )}
        </div>
        {step > 0 && (
          <div className="mx-auto max-w-3xl px-4 pb-3">
            <Progress value={progressValue} aria-label={`Onboarding progress: step ${step} of ${totalSteps}`} />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="mx-auto max-w-3xl px-4 py-8">
        {renderStep()}
      </div>
    </div>
  )
}
