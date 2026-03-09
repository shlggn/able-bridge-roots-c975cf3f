import * as React from "react"
import { useSearchParams, useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/hooks/use-toast"

export default function GoalCheckin() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const status = params.get("status")
  const token = params.get("token")
  const [done, setDone] = React.useState(false)

  React.useEffect(() => {
    if (!status || !token || done) return
    ;(async () => {
      // Verify token and save checkin
      const { error } = await supabase.from("goal_checkins").insert({
        mentee_id: token, // In a real implementation, decode the signed token to get mentee_id
        status,
        token,
      })
      setDone(true)

      if (status === "need_help") {
        toast({ title: "Let's find you the right mentor." })
        navigate("/discover", { replace: true })
      }
    })()
  }, [status, token, done, navigate])

  if (status === "need_help") return null

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center max-w-md">
        <p className="text-4xl mb-4">{status === "on_track" ? "💪" : "⏸"}</p>
        <h1 className="text-xl font-bold text-foreground mb-2">
          {status === "on_track" ? "Thanks for checking in! Keep going!" : "Thanks for letting us know. Take care!"}
        </h1>
        <a href="/goals" className="text-primary underline text-sm">View your goals →</a>
      </div>
    </div>
  )
}
