import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { XCircle } from "lucide-react"

export default function BookingCancelled() {
  const navigate = useNavigate()

  return (
    <PageLayout>
      <div className="max-w-md mx-auto text-center py-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4">
          <XCircle className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Payment cancelled</h1>
        <p className="text-muted-foreground mb-6">
          Your session was not booked. No payment was processed.
        </p>
        <div className="flex flex-col gap-2">
          <Button variant="primary" onClick={() => navigate("/discover")}>
            Browse mentors
          </Button>
          <Button variant="outline" onClick={() => navigate(-1)}>
            Try again
          </Button>
        </div>
      </div>
    </PageLayout>
  )
}
