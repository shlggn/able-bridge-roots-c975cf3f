import * as React from "react"
import { Link } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { AuthCard, AuthError } from "@/components/auth/AuthCard"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export default function ForgotPassword() {
  const [email, setEmail] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [sent, setSent] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email.trim()) { setError("Please enter your email."); return }

    setLoading(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)

    if (resetError) {
      setError(resetError.message)
      return
    }
    setSent(true)
  }

  if (sent) {
    return (
      <AuthCard title="Reset link sent" subtitle="Check your email for a password reset link.">
        <Link to="/login" className="text-sm text-primary hover:underline flex justify-center">
          Back to login
        </Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Forgot password?" subtitle="Enter your email and we'll send you a reset link.">
      <AuthError message={error} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <Button type="submit" className="w-full" loading={loading}>
          Send reset link
        </Button>
      </form>
      <p className="text-sm text-center text-muted-foreground mt-4">
        <Link to="/login" className="text-primary hover:underline">Back to login</Link>
      </p>
    </AuthCard>
  )
}
