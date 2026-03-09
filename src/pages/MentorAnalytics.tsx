import * as React from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { useFeatureFlag } from "@/hooks/useFeatureFlag"
import { useAnalytics } from "@/hooks/useAnalytics"
import { Skeleton } from "@/components/ui/skeleton"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts"
import {
  Calendar, Star, DollarSign, Eye, TrendingUp, MessageSquare,
} from "lucide-react"

function KpiCard({ icon: Icon, label, value, sub, ariaLabel }: {
  icon: React.ElementType; label: string; value: string; sub?: string; ariaLabel: string
}) {
  return (
    <Card className="p-5" aria-label={ariaLabel}>
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </div>
    </Card>
  )
}

export default function MentorAnalytics() {
  const navigate = useNavigate()
  const enabled = useFeatureFlag("feature_mentor_analytics")
  const [range, setRange] = React.useState<"30d" | "90d" | "all">("30d")
  const { data, loading } = useAnalytics(range)

  React.useEffect(() => {
    if (enabled === false) navigate("/discover", { replace: true })
  }, [enabled, navigate])

  if (enabled === null || loading) {
    return (
      <PageLayout>
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
        </div>
      </PageLayout>
    )
  }

  if (!data) return null

  const ranges = [
    { key: "30d" as const, label: "Last 30 days" },
    { key: "90d" as const, label: "Last 90 days" },
    { key: "all" as const, label: "All time" },
  ]

  return (
    <PageLayout>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground">Your Impact</h1>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {ranges.map(r => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`px-3 py-1.5 text-sm rounded-md font-medium transition-colors ${
                range === r.key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <KpiCard
          icon={Calendar}
          label="Total sessions"
          value={String(data.totalSessions)}
          sub={`${data.monthSessions} this month`}
          ariaLabel={`Total sessions delivered: ${data.totalSessions}. ${data.monthSessions} this month.`}
        />
        <KpiCard
          icon={Star}
          label="Average rating"
          value={data.averageRating ? `★ ${data.averageRating.toFixed(1)}` : "—"}
          sub={data.reviewCount > 0 ? `(${data.reviewCount} reviews)` : "No reviews yet"}
          ariaLabel={`Average rating: ${data.averageRating?.toFixed(1) || "none"}. ${data.reviewCount} reviews.`}
        />
        <KpiCard
          icon={DollarSign}
          label="Total earnings"
          value={`$${data.totalEarnings.toFixed(0)}`}
          sub={`$${data.monthEarnings.toFixed(0)} this month`}
          ariaLabel={`Total earnings: $${data.totalEarnings.toFixed(0)}. $${data.monthEarnings.toFixed(0)} this month.`}
        />
        <KpiCard
          icon={Eye}
          label="Profile views (30d)"
          value={String(data.profileViews30d)}
          ariaLabel={`Profile views last 30 days: ${data.profileViews30d}`}
        />
        <KpiCard
          icon={TrendingUp}
          label="Booking conversion"
          value={`${data.bookingConversion}%`}
          ariaLabel={`Booking conversion rate: ${data.bookingConversion}%`}
        />
        <KpiCard
          icon={MessageSquare}
          label="Session completion"
          value={`${data.sessionCompletionRate}%`}
          ariaLabel={`Session completion rate: ${data.sessionCompletionRate}%`}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Sessions over time */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Sessions over time</h3>
          <div role="img" aria-label="Bar chart showing sessions delivered per week over the last 8 weeks">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.sessionsOverTime}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="week" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Rating trend */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Rating trend</h3>
          <div role="img" aria-label="Line chart showing rating trend over last 10 reviews">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.ratingTrend}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="index" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip />
                <ReferenceLine y={4} stroke="hsl(var(--muted-foreground))" strokeDasharray="5 5" label="Good" />
                <Line type="monotone" dataKey="rating" stroke="hsl(45, 93%, 47%)" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Top services */}
      {data.topServices.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Top services</h3>
          <div role="img" aria-label="Horizontal bar chart showing top services by bookings">
            <ResponsiveContainer width="100%" height={Math.max(150, data.topServices.length * 40)}>
              <BarChart data={data.topServices} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis type="number" allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                <YAxis dataKey="name" type="category" width={160} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}
    </PageLayout>
  )
}
