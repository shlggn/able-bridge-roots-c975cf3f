import { Link } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle2 } from "lucide-react"

export default function BookingSuccess() {
  return (
    <PageLayout>
      <div className="max-w-xl mx-auto py-12">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Booking confirmed</h1>
            <p className="text-muted-foreground mb-6">
              Your session is on the books. Your mentor has been notified and will reach out with next steps.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <Button asChild variant="primary">
                <Link to="/sessions">View my sessions</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/discover">Discover more mentors</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  )
}
