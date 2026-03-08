import * as React from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { AuthCard, AuthError } from "@/components/auth/AuthCard"
import { PasswordInput, isPasswordStrong } from "@/components/auth/PasswordInput"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"

export default function ResetPassword() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!isPasswordStrong(password)) {
      setError("Password doesn't meet the requirements.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }

    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setLoading(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    toast({ title: "Password updated successfully" })
    navigate("/login", { replace: true })
  }

  return (
    <AuthCard title="Set new password" subtitle="Choose a strong password for your account.">
      <AuthError message={error} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <PasswordInput
          label="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          showStrength
          required
          autoComplete="new-password"
        />
        <PasswordInput
          label="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          autoComplete="new-password"
        />
        <Button type="submit" className="w-full" loading={loading}>
          Update password
        </Button>
      </form>
    </AuthCard>
  )
}
