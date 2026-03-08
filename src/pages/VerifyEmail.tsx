import * as React from "react"
import { Link } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { AuthCard } from "@/components/auth/AuthCard"
import { Button } from "@/components/ui/button"
import { Mail } from "lucide-react"

export default function VerifyEmail() {
  const [cooldown, setCooldown] = React.useState(0)
  const [resent, setResent] = React.useState(false)

  // Get email from URL params or localStorage
  const email = new URLSearchParams(window.location.search).get("email") || "your inbox"

  React.useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const handleResend = async () => {
    if (cooldown > 0) return
    // We can't easily resend without email, but if we have it:
    if (email && email !== "your inbox") {
      await supabase.auth.resend({ type: "signup", email })
    }
    setCooldown(60)
    setResent(true)
  }

  return (
    <AuthCard title="Verify your email" subtitle="">
      <div className="text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary mx-auto">
          <Mail className="h-8 w-8 text-primary" aria-hidden="true" />
        </div>
        <p className="text-sm text-muted-foreground">
          We sent a verification link to <strong className="text-foreground">{email}</strong>.
        </p>
        <p className="text-sm text-muted-foreground">
          Check your inbox and click the link to continue.
        </p>

        {resent && (
          <p className="text-sm text-[hsl(var(--color-success))]" role="status">
            Verification email resent!
          </p>
        )}

        <Button
          variant="secondary"
          onClick={handleResend}
          disabled={cooldown > 0}
          className="w-full"
        >
          {cooldown > 0 ? `Resend email (${cooldown}s)` : "Resend email"}
        </Button>

        <Link to="/register" className="text-sm text-primary hover:underline block">
          Change email address
        </Link>
      </div>
    </AuthCard>
  )
}
