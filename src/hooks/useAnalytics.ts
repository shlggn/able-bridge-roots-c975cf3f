import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"

interface AnalyticsData {
  totalSessions: number
  monthSessions: number
  averageRating: number | null
  reviewCount: number
  totalEarnings: number
  monthEarnings: number
  profileViews30d: number
  bookingConversion: number
  responseRate: number
  sessionsOverTime: { week: string; count: number }[]
  ratingTrend: { index: number; rating: number; date: string }[]
  topServices: { name: string; count: number }[]
  sessionCompletionRate: number
}

export function useAnalytics(range: "30d" | "90d" | "all") {
  const { user } = useAuth()
  const [data, setData] = React.useState<AnalyticsData | null>(null)
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!user) return
    const load = async () => {
      setLoading(true)
      const now = new Date()
      const monthAgo = new Date(now)
      monthAgo.setDate(monthAgo.getDate() - 30)
      const rangeStart = range === "30d"
        ? new Date(now.getTime() - 30 * 86400000)
        : range === "90d"
          ? new Date(now.getTime() - 90 * 86400000)
          : new Date("2020-01-01")

      // Fetch bookings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, status, scheduled_at, completed_at, service_id, created_at")
        .eq("mentor_id", user.id)

      const allBookings = bookings || []
      const completedAll = allBookings.filter(b => b.status === "completed")
      const completedMonth = completedAll.filter(b =>
        b.completed_at && new Date(b.completed_at) >= monthAgo
      )
      const rangeBookings = allBookings.filter(b =>
        b.created_at && new Date(b.created_at) >= rangeStart
      )

      // Transactions
      const { data: txs } = await supabase
        .from("transactions")
        .select("mentor_payout_usd, created_at, booking_id")
        .in("booking_id", allBookings.map(b => b.id))

      const allTxs = txs || []
      const totalEarnings = allTxs.reduce((s, t) => s + Number(t.mentor_payout_usd || 0), 0)
      const monthEarnings = allTxs
        .filter(t => t.created_at && new Date(t.created_at) >= monthAgo)
        .reduce((s, t) => s + Number(t.mentor_payout_usd || 0), 0)

      // Reviews
      const { data: reviews } = await supabase
        .from("reviews")
        .select("rating, created_at")
        .eq("mentor_id", user.id)
        .eq("is_visible", true)
        .order("created_at", { ascending: true })

      const allReviews = reviews || []
      const avgRating = allReviews.length > 0
        ? allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length
        : null

      // Profile views
      const { count: viewCount } = await supabase
        .from("profile_views")
        .select("id", { count: "exact", head: true })
        .eq("mentor_id", user.id)
        .gte("viewed_at", monthAgo.toISOString())

      const profileViews30d = viewCount || 0
      const confirmedMonth = allBookings.filter(b =>
        ["confirmed", "completed"].includes(b.status) &&
        b.created_at && new Date(b.created_at) >= monthAgo
      ).length
      const bookingConversion = profileViews30d > 0
        ? Math.round((confirmedMonth / profileViews30d) * 100)
        : 0

      // Sessions over time (last 8 weeks)
      const sessionsOverTime: { week: string; count: number }[] = []
      for (let i = 7; i >= 0; i--) {
        const wStart = new Date(now.getTime() - (i + 1) * 7 * 86400000)
        const wEnd = new Date(now.getTime() - i * 7 * 86400000)
        const label = `W${8 - i}`
        const count = completedAll.filter(b =>
          b.completed_at && new Date(b.completed_at) >= wStart && new Date(b.completed_at) < wEnd
        ).length
        sessionsOverTime.push({ week: label, count })
      }

      // Rating trend (last 10)
      const last10 = allReviews.slice(-10)
      const ratingTrend = last10.map((r, i) => ({
        index: i + 1,
        rating: r.rating,
        date: new Date(r.created_at || "").toLocaleDateString(),
      }))

      // Top services
      const { data: services } = await supabase
        .from("services")
        .select("id, title")
        .eq("mentor_id", user.id)

      const svcMap = new Map((services || []).map(s => [s.id, s.title]))
      const svcCounts = new Map<string, number>()
      for (const b of completedAll) {
        const name = svcMap.get(b.service_id) || "Unknown"
        svcCounts.set(name, (svcCounts.get(name) || 0) + 1)
      }
      const topServices = Array.from(svcCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)

      // Session completion rate
      const nonPending = allBookings.filter(b => b.status !== "pending")
      const completionRate = nonPending.length > 0
        ? Math.round((completedAll.length / nonPending.length) * 100)
        : 100

      setData({
        totalSessions: completedAll.length,
        monthSessions: completedMonth.length,
        averageRating: avgRating,
        reviewCount: allReviews.length,
        totalEarnings,
        monthEarnings,
        profileViews30d,
        bookingConversion,
        responseRate: 0, // Would need message tracking
        sessionsOverTime,
        ratingTrend,
        topServices,
        sessionCompletionRate: completionRate,
      })
      setLoading(false)
    }
    load()
  }, [user, range])

  return { data, loading }
}
