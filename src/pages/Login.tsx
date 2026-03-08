import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { AuthCard, AuthDivider, AuthError } from "@/components/auth/AuthCard"
import { SocialAuthButtons } from "@/components/auth/SocialAuthButtons"
import { PasswordInput } from "@/components/auth/PasswordInput"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default function Login() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!email.trim() || !password) {
      setError("Please enter your email and password.")
      return
    }

    setLoading(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)

    if (signInError) {
      if (signInError.message.includes("Invalid login")) {
        setError("Incorrect email or password. Please try again.")
      } else if (signInError.message.includes("Email not confirmed")) {
        setError("Please verify your email first.")
      } else if (signInError.message.includes("rate")) {
        setError("Too many attempts. Please wait 60 seconds and try again.")
      } else {
        setError(signInError.message)
      }
      return
    }

    // Redirect handled by AuthContext
  }

  // Redirect after login when profile is loaded
  React.useEffect(() => {
    if (profile) {
      if (!profile.onboarding_complete) {
        navigate("/onboarding", { replace: true })
      } else {
        navigate("/", { replace: true })
      }
    }
  }, [profile, navigate])

  return (
    <AuthCard title="Welcome back" subtitle="Log in to your AbleBridge account">
      <AuthError message={error} />
      <SocialAuthButtons loading={loading} setError={setError} />
      <AuthDivider />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <div className="flex justify-end mt-1">
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
        </div>
        <Button type="submit" className="w-full" loading={loading}>
          Log in
        </Button>
      </form>
      <p className="text-sm text-center text-muted-foreground mt-4">
        Don't have an account?{" "}
        <Link to="/register" className="text-primary hover:underline">Sign up</Link>
      </p>
    </AuthCard>
  )
}
