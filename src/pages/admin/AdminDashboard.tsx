import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useNavigate } from "react-router-dom"
import {
  Users, Star, Calendar, DollarSign, TrendingUp, AlertTriangle,
  Flag, RefreshCcw, MessageSquare, ShieldCheck
} from "lucide-react"
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts"
import { format, subDays } from "date-fns"

interface Stats {
  total_users: number
  active_mentors: number
  total_mentors: number
  sessions_this_week: number
  total_sessions: number
  revenue_this_week: number
  platform_fees_month: number
  open_reports: number
  pending_verifications: number
  pending_refunds: number
  flagged_reviews: number
}

export default function AdminDashboard() {
  const { adminCall } = useAdmin()
  const navigate = useNavigate()
  const [stats, setStats] = React.useState<Stats | null>(null)
  const [chartData, setChartData] = React.useState<{ signups: any[]; sessions: any[]; revenue: any[] }>({ signups: [], sessions: [], revenue: [] })
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    async function load() {
      const [statsRes, chartsRes] = await Promise.all([
        adminCall("get_stats"),
        adminCall("get_chart_data"),
      ])
      setStats(statsRes)
      setChartData(chartsRes)
      setLoading(false)
    }
    load()
  }, [adminCall])

  const signupChart = React.useMemo(() => {
    const days: Record<string, { date: string; mentees: number; mentors: number }> = {}
    for (let i = 29; i >= 0; i--) {
      const d = format(subDays(new Date(), i), "MMM d")
      days[d] = { date: d, mentees: 0, mentors: 0 }
    }
    for (const s of chartData.signups) {
      const d = format(new Date(s.created_at), "MMM d")
      if (days[d]) {
        if (s.role === "mentee") days[d].mentees++
        else days[d].mentors++
      }
    }
    return Object.values(days)
  }, [chartData.signups])

  const sessionChart = React.useMemo(() => {
    const days: Record<string, { date: string; count: number }> = {}
    for (let i = 29; i >= 0; i--) {
      const d = format(subDays(new Date(), i), "MMM d")
      days[d] = { date: d, count: 0 }
    }
    for (const s of chartData.sessions) {
      const d = format(new Date(s.created_at), "MMM d")
      if (days[d]) days[d].count++
    }
    return Object.values(days)
  }, [chartData.sessions])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      </div>
    )
  }

  const kpis = [
    { label: "Total Users", value: stats?.total_users || 0, icon: Users, color: "text-primary" },
    { label: "Mentors (Active / Total)", value: `${stats?.active_mentors || 0} / ${stats?.total_mentors || 0}`, icon: Star, color: "text-[hsl(var(--color-warning))]" },
    { label: "Sessions This Week", value: stats?.sessions_this_week || 0, sub: `${stats?.total_sessions || 0} total`, icon: Calendar, color: "text-[hsl(var(--color-success))]" },
    { label: "Revenue This Week", value: `$${(stats?.revenue_this_week || 0).toFixed(2)}`, icon: DollarSign, color: "text-[hsl(var(--color-success))]" },
    { label: "Platform Fees (Month)", value: `$${(stats?.platform_fees_month || 0).toFixed(2)}`, icon: TrendingUp, color: "text-primary" },
    { label: "Open Reports", value: stats?.open_reports || 0, icon: AlertTriangle, color: (stats?.open_reports || 0) > 0 ? "text-destructive" : "text-muted-foreground" },
  ]

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`h-10 w-10 rounded-lg bg-muted flex items-center justify-center ${kpi.color}`}>
                <kpi.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                {"sub" in kpi && kpi.sub && <p className="text-[10px] text-muted-foreground">{kpi.sub}</p>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-[hsl(var(--color-warning))]/30">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Pending Verifications</p>
              <p className="text-2xl font-bold text-foreground">{stats?.pending_verifications || 0}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/admin/mentors")}>
              <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Review
            </Button>
          </CardContent>
        </Card>
        <Card className={(stats?.open_reports || 0) > 0 ? "border-destructive/30" : ""}>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Open Reports</p>
              <p className="text-2xl font-bold text-foreground">{stats?.open_reports || 0}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/admin/moderation")}>
              <AlertTriangle className="h-3.5 w-3.5 mr-1" /> Queue
            </Button>
          </CardContent>
        </Card>
        <Card className={(stats?.pending_refunds || 0) > 0 ? "border-[hsl(var(--color-warning))]/30" : ""}>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Pending Refunds</p>
              <p className="text-2xl font-bold text-foreground">{stats?.pending_refunds || 0}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/admin/refunds")}>
              <RefreshCcw className="h-3.5 w-3.5 mr-1" /> Review
            </Button>
          </CardContent>
        </Card>
        <Card className={(stats?.flagged_reviews || 0) > 0 ? "border-destructive/30" : ""}>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Flagged Reviews</p>
              <p className="text-2xl font-bold text-foreground">{stats?.flagged_reviews || 0}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate("/admin/reviews")}>
              <Flag className="h-3.5 w-3.5 mr-1" /> View
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm">New Signups (30 days)</CardTitle></CardHeader>
          <CardContent>
            <div role="img" aria-label="Line chart showing new user signups over the past 30 days">
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={signupChart}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="mentees" stroke="hsl(var(--primary))" strokeWidth={2} name="Mentees" />
                  <Line type="monotone" dataKey="mentors" stroke="hsl(var(--color-warning))" strokeWidth={2} name="Mentors" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Sessions per Day (30 days)</CardTitle></CardHeader>
          <CardContent>
            <div role="img" aria-label="Bar chart showing sessions per day">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={sessionChart}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Sessions" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
