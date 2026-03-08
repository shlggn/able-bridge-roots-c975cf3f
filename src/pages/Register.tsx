import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { AuthCard, AuthDivider, AuthError } from "@/components/auth/AuthCard"
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons"
import { PasswordInput, isPasswordStrong } from "@/components/auth/PasswordInput"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default function Register() {
  const navigate = useNavigate()
  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({})
  const [loading, setLoading] = React.useState(false)
  const [success, setSuccess] = React.useState(false)

  const validate = () => {
    const errors: Record<string, string> = {}
    if (!fullName.trim()) errors.fullName = "Full name is required"
    if (!email.trim()) errors.email = "Email is required"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email"
    if (!password) errors.password = "Password is required"
    else if (!isPasswordStrong(password)) errors.password = "Password doesn't meet requirements"
    if (password !== confirmPassword) errors.confirmPassword = "Passwords don't match"
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!validate()) return

    setLoading(true)
    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: window.location.origin,
      },
    })
    setLoading(false)

    if (signUpError) {
      if (signUpError.message.includes("already registered")) {
        setError("An account with this email already exists. Log in instead?")
      } else {
        setError(signUpError.message)
      }
      return
    }

    setSuccess(true)
  }

  if (success) {
    return (
      <AuthCard title="Check your email" subtitle={`We sent a verification link to ${email}`}>
        <p className="text-sm text-muted-foreground text-center mb-4">
          Click the link in your email to verify your account and continue.
        </p>
        <Link to="/login" className="text-sm text-primary hover:underline flex justify-center">
          Back to login
        </Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Create your account" subtitle="Join the AbleBridge community">
      <AuthError message={error} />
      <SocialAuthButtons loading={loading} setError={setError} />
      <AuthDivider />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Full name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={fieldErrors.fullName}
          required
          autoComplete="name"
        />
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          required
          autoComplete="email"
        />
        <PasswordInput
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          showStrength
          required
          autoComplete="new-password"
        />
        <PasswordInput
          label="Confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={fieldErrors.confirmPassword}
          required
          autoComplete="new-password"
        />
        <Button type="submit" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>
      <p className="text-sm text-center text-muted-foreground mt-4">
        Already have an account?{" "}
        <Link to="/login" className="text-primary hover:underline">Log in</Link>
      </p>
    </AuthCard>
  )
}
