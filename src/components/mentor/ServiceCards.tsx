import * as React from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "@/integrations/supabase/client"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/EmptyState"
import { BookingDrawer } from "@/components/booking/BookingDrawer"
import { getServiceType } from "@/lib/serviceTypes"
import { Clock, Video, FileText, ArrowLeftRight, BookOpen, ChevronDown } from "lucide-react"
import type { ServiceData } from "@/hooks/useServices"

interface Props {
  mentorId: string
  mentorName: string
  mentorAvatar?: string | null
}

function DeliveryInfo({ service }: { service: ServiceData }) {
  const formatLabel: Record<string, { label: string; icon: React.ReactNode }> = {
    live: { label: "Live Video", icon: <Video className="h-3 w-3" /> },
    async: { label: "Async", icon: <FileText className="h-3 w-3" /> },
    either: { label: "Live or Async", icon: <ArrowLeftRight className="h-3 w-3" /> },
  }
  const f = formatLabel[service.delivery_format] || formatLabel.live
  const durationLabel = service.delivery_format === "async"
    ? `Returns in ${service.async_turnaround_days || 3} days`
    : service.duration_minutes ? `${service.duration_minutes} min` : null

  return (
    <span className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
      <span className="inline-flex items-center gap-1">{f.icon} {f.label}</span>
      {durationLabel && (
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" aria-hidden="true" /> {durationLabel}
        </span>
      )}
    </span>
  )
}

export function ServiceCards({ mentorId, mentorName, mentorAvatar }: Props) {
  const [services, setServices] = React.useState<ServiceData[]>([])
  const [loading, setLoading] = React.useState(true)
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({})
  const [bookingService, setBookingService] = React.useState<ServiceData | null>(null)

  React.useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("services")
        .select("*")
        .eq("mentor_id", mentorId)
        .eq("is_active", true)
        .eq("is_draft", false)
        .order("is_free", { ascending: false })
        .order("price_usd", { ascending: true })
        .order("created_at", { ascending: true })
      if (data) {
        setServices(data.map(s => ({
          ...s,
          pre_booking_questions: Array.isArray(s.pre_booking_questions)
            ? s.pre_booking_questions as unknown as import("@/hooks/useServices").PreBookingQuestion[]
            : [],
        })) as ServiceData[])
      }
      setLoading(false)
    }
    load()
  }, [mentorId])

  if (loading) return <div className="space-y-3">{[1, 2].map(i => <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />)}</div>

  if (services.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        heading="No services yet"
        description={`${mentorName} hasn't added services yet.`}
      />
    )
  }

  return (
    <>
      <div className="space-y-4">
        {services.map((service) => {
          const st = getServiceType(service.type)
          const Icon = st.icon
          const isExpanded = expanded[service.id]
          const descTruncated = service.description.length > 120

          return (
            <div key={service.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary">
                  <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-foreground">{service.title}</h3>
                    {service.is_free ? (
                      <Badge className="bg-success text-primary-foreground shrink-0">Free</Badge>
                    ) : (
                      <Badge variant="default" className="shrink-0">${Number(service.price_usd).toFixed(0)}</Badge>
                    )}
                  </div>
                  <div className="mt-1.5">
                    <DeliveryInfo service={service} />
                  </div>
                  <div className="mt-2">
                    <p className="text-sm text-foreground whitespace-pre-wrap">
                      {isExpanded || !descTruncated
                        ? service.description
                        : service.description.slice(0, 120) + "…"}
                    </p>
                    {descTruncated && (
                      <button
                        onClick={() => setExpanded(prev => ({ ...prev, [service.id]: !isExpanded }))}
                        className="text-xs text-primary hover:underline mt-1 min-h-[28px] inline-flex items-center gap-0.5"
                      >
                        {isExpanded ? "Show less" : "Read more"}
                        <ChevronDown className={`h-3 w-3 transition-transform ${isExpanded ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <Button variant="primary" className="w-full mt-4" onClick={() => setBookingService(service)}>
                    Book This
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {bookingService && (
        <BookingDrawer
          open={!!bookingService}
          onClose={() => setBookingService(null)}
          service={bookingService}
          mentorId={mentorId}
          mentorName={mentorName}
          mentorAvatar={mentorAvatar}
        />
      )}
    </>
  )
}
