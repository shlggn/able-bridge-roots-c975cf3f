import * as React from "react"
import { useNavigate, useParams } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { RadioCard } from "@/components/onboarding/OnboardingShared"
import { useServices, type ServiceData, type PreBookingQuestion } from "@/hooks/useServices"
import { SERVICE_TYPES, getServiceType } from "@/lib/serviceTypes"
import { useAuth } from "@/contexts/AuthContext"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "sonner"
import {
  Video, FileText, ArrowLeftRight, Plus, Trash2, GripVertical, AlertCircle, ArrowLeft,
} from "lucide-react"

const DURATION_OPTIONS = [15, 30, 45, 60, 90]
const TURNAROUND_OPTIONS = [
  { value: 2, label: "2 business days" },
  { value: 3, label: "3 business days" },
  { value: 5, label: "5 business days" },
  { value: 7, label: "7 business days" },
]
const CANCELLATION_OPTIONS = [
  { value: "no_cancellation", label: "No cancellations after booking (no refunds)" },
  { value: "up_to_24h", label: "Up to 24 hours before — full refund" },
  { value: "up_to_48h", label: "Up to 48 hours before — full refund" },
  { value: "anytime", label: "Any time — full refund" },
]
const SUGGESTED_QUESTIONS = [
  "What role are you currently applying for?",
  "What's the biggest challenge in your job search right now?",
  "What specific disability-related challenges should I know about?",
]

interface FormState {
  type: string
  title: string
  description: string
  delivery_format: string
  duration_minutes: number | null
  duration_custom: boolean
  custom_duration: number
  async_turnaround_days: number | null
  video_setup: string | null
  custom_video_link: string | null
  is_free: boolean
  price_usd: number | null
  max_weekly_bookings: number | null
  pre_booking_questions: PreBookingQuestion[]
  cancellation_policy: string
}

const defaultForm: FormState = {
  type: "",
  title: "",
  description: "",
  delivery_format: "",
  duration_minutes: 30,
  duration_custom: false,
  custom_duration: 30,
  async_turnaround_days: 3,
  video_setup: "platform",
  custom_video_link: "",
  is_free: true,
  price_usd: null,
  max_weekly_bookings: null,
  pre_booking_questions: [],
  cancellation_policy: "anytime",
}

export default function ServiceForm() {
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id && id !== "new"
  const navigate = useNavigate()
  const { user } = useAuth()
  const { createService, updateService } = useServices()
  const [form, setForm] = React.useState<FormState>(defaultForm)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [loading, setLoading] = React.useState(isEdit)
  const [submitting, setSubmitting] = React.useState(false)

  // Load existing service for editing
  React.useEffect(() => {
    if (!isEdit || !user) return
    async function load() {
      const { data } = await supabase.from("services").select("*").eq("id", id).eq("mentor_id", user!.id).single()
      if (data) {
        const questions = Array.isArray(data.pre_booking_questions)
          ? data.pre_booking_questions as unknown as PreBookingQuestion[]
          : []
        const isCustomDuration = data.duration_minutes && !DURATION_OPTIONS.includes(data.duration_minutes)
        setForm({
          type: data.type,
          title: data.title,
          description: data.description,
          delivery_format: data.delivery_format,
          duration_minutes: data.duration_minutes,
          duration_custom: !!isCustomDuration,
          custom_duration: data.duration_minutes || 30,
          async_turnaround_days: data.async_turnaround_days,
          video_setup: data.video_setup,
          custom_video_link: data.custom_video_link,
          is_free: data.is_free,
          price_usd: data.price_usd ? Number(data.price_usd) : null,
          max_weekly_bookings: data.max_weekly_bookings,
          pre_booking_questions: questions,
          cancellation_policy: data.cancellation_policy,
        })
      }
      setLoading(false)
    }
    load()
  }, [id, isEdit, user])

  const update = (patch: Partial<FormState>) => setForm(prev => ({ ...prev, ...patch }))

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!form.type) errs.type = "Select a service type"
    if (!form.title.trim()) errs.title = "Title is required"
    if (!form.description.trim()) errs.description = "Description is required"
    if (!form.delivery_format) errs.delivery_format = "Select a delivery format"
    if ((form.delivery_format === "live" || form.delivery_format === "either") && !form.duration_minutes) {
      errs.duration_minutes = "Select a duration"
    }
    if (form.video_setup === "custom_link" && form.custom_video_link && !form.custom_video_link.startsWith("https://")) {
      errs.custom_video_link = "Please enter a valid URL starting with https://"
    }
    if (!form.is_free && (!form.price_usd || form.price_usd < 5 || form.price_usd > 500)) {
      errs.price_usd = "Price must be between $5 and $500"
    }
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      const first = document.querySelector('[data-error="true"]')
      first?.scrollIntoView({ behavior: "smooth", block: "center" })
    }
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (asDraft: boolean) => {
    if (!asDraft && !validate()) return
    setSubmitting(true)
    const payload = {
      type: form.type,
      title: form.title,
      description: form.description,
      delivery_format: form.delivery_format,
      duration_minutes: form.delivery_format === "async" ? null : (form.duration_custom ? form.custom_duration : form.duration_minutes),
      async_turnaround_days: form.delivery_format === "live" ? null : form.async_turnaround_days,
      video_setup: (form.delivery_format === "live" || form.delivery_format === "either") ? form.video_setup : null,
      custom_video_link: form.video_setup === "custom_link" ? form.custom_video_link : null,
      is_free: form.is_free,
      price_usd: form.is_free ? null : form.price_usd,
      max_weekly_bookings: form.max_weekly_bookings,
      pre_booking_questions: form.pre_booking_questions,
      cancellation_policy: form.cancellation_policy,
      is_active: !asDraft,
      is_draft: asDraft,
    }
    if (isEdit) {
      await updateService(id!, payload)
    } else {
      await createService(payload)
    }
    setSubmitting(false)
    navigate("/mentor/services")
  }

  const showLiveFields = form.delivery_format === "live" || form.delivery_format === "either"
  const showAsyncFields = form.delivery_format === "async" || form.delivery_format === "either"

  if (loading) {
    return <PageLayout><Skeleton className="h-64 max-w-3xl mx-auto" /></PageLayout>
  }

  return (
    <PageLayout>
      <div className="max-w-3xl mx-auto">
        <button onClick={() => navigate("/mentor/services")} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground min-h-[44px] mb-4">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to services
        </button>

        <h1 className="text-2xl font-bold text-foreground mb-6">{isEdit ? "Edit Service" : "Add New Service"}</h1>

        {Object.keys(errors).length > 0 && (
          <div className="rounded-lg border border-destructive bg-destructive/5 p-4 mb-6" role="alert">
            <div className="flex items-center gap-2 text-destructive font-medium text-sm">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              Please fix the errors below before publishing
            </div>
          </div>
        )}

        <div className="space-y-10">
          {/* Field 1: Service Type */}
          <fieldset data-error={!!errors.type}>
            <legend className="text-sm font-medium text-foreground mb-3">
              What type of service is this? <span className="text-destructive">*</span>
            </legend>
            {errors.type && <p className="text-sm text-destructive mb-2" role="alert">{errors.type}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" role="radiogroup" aria-label="Service type">
              {SERVICE_TYPES.map((st) => {
                const selected = form.type === st.value
                return (
                  <button
                    key={st.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      update({ type: st.value, title: form.title || st.defaultTitle })
                    }}
                    className={`text-left rounded-xl border-2 p-4 transition-all min-h-[44px] ${
                      selected ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card hover:border-primary/30"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="text-2xl" aria-hidden="true">{st.emoji}</span>
                      <div>
                        <p className="font-medium text-sm text-foreground">{st.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{st.description}</p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </fieldset>

          {/* Field 2: Title */}
          <Input
            label="Service title"
            required
            value={form.title}
            onChange={(e) => update({ title: e.target.value })}
            maxLength={80}
            showCount
            error={errors.title}
            data-error={!!errors.title}
          />

          {/* Field 3: Description */}
          <Textarea
            label="Description"
            required
            value={form.description}
            onChange={(e) => update({ description: e.target.value })}
            maxLength={500}
            showCount
            error={errors.description}
            placeholder={"Tell the mentee:\n• What to prepare before the session\n• What you'll cover together\n• What they can expect to walk away with"}
            data-error={!!errors.description}
          />

          {/* Field 4: Delivery Format */}
          <fieldset data-error={!!errors.delivery_format}>
            <legend className="text-sm font-medium text-foreground mb-3">
              Delivery format <span className="text-destructive">*</span>
            </legend>
            {errors.delivery_format && <p className="text-sm text-destructive mb-2" role="alert">{errors.delivery_format}</p>}
            <div className="space-y-3" role="radiogroup" aria-label="Delivery format">
              <RadioCard
                title="Live video session"
                description="We meet face-to-face via video at a scheduled time"
                selected={form.delivery_format === "live"}
                onClick={() => update({ delivery_format: "live" })}
                icon={<Video className="h-5 w-5 text-primary" />}
              />
              <RadioCard
                title="Async (document/file submission)"
                description="Mentee submits materials, you return written feedback within your set timeframe"
                selected={form.delivery_format === "async"}
                onClick={() => update({ delivery_format: "async" })}
                icon={<FileText className="h-5 w-5 text-primary" />}
              />
              <RadioCard
                title="Mentee can choose"
                description="Offer both options — mentee picks at booking time"
                selected={form.delivery_format === "either"}
                onClick={() => update({ delivery_format: "either" })}
                icon={<ArrowLeftRight className="h-5 w-5 text-primary" />}
              />
            </div>

            {showLiveFields && (
              <div className="mt-4 space-y-3 pl-4 border-l-2 border-border">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-foreground">Session duration</label>
                  <div className="flex flex-wrap gap-2">
                    {DURATION_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => update({ duration_minutes: d, duration_custom: false })}
                        className={`rounded-lg border px-3 py-2 text-sm min-h-[44px] transition-colors ${
                          !form.duration_custom && form.duration_minutes === d
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border hover:bg-secondary"
                        }`}
                      >
                        {d} min
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => update({ duration_custom: true, duration_minutes: form.custom_duration })}
                      className={`rounded-lg border px-3 py-2 text-sm min-h-[44px] transition-colors ${
                        form.duration_custom
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border hover:bg-secondary"
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                  {form.duration_custom && (
                    <Input
                      type="number"
                      value={String(form.custom_duration)}
                      onChange={(e) => {
                        const v = Number(e.target.value)
                        update({ custom_duration: v, duration_minutes: v })
                      }}
                      helperText="Duration in minutes"
                    />
                  )}
                </div>
              </div>
            )}

            {showAsyncFields && (
              <div className="mt-4 space-y-1.5 pl-4 border-l-2 border-border">
                <label className="block text-sm font-medium text-foreground">Delivery turnaround</label>
                <select
                  value={form.async_turnaround_days || 3}
                  onChange={(e) => update({ async_turnaround_days: Number(e.target.value) })}
                  className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
                >
                  {TURNAROUND_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
            )}
          </fieldset>

          {/* Field 5: Video Setup */}
          {showLiveFields && (
            <fieldset>
              <legend className="text-sm font-medium text-foreground mb-3">Video setup</legend>
              <div className="space-y-3" role="radiogroup" aria-label="Video setup">
                <RadioCard
                  title="Use AbleBridge video room (recommended)"
                  description="Includes live captions for accessibility"
                  selected={form.video_setup === "platform"}
                  onClick={() => update({ video_setup: "platform" })}
                />
                <RadioCard
                  title="Use my own video link"
                  description="Provide your Zoom / Meet / Teams link"
                  selected={form.video_setup === "custom_link"}
                  onClick={() => update({ video_setup: "custom_link" })}
                />
              </div>
              {form.video_setup === "custom_link" && (
                <div className="mt-3 pl-4 border-l-2 border-border">
                  <Input
                    label="Your video link"
                    value={form.custom_video_link || ""}
                    onChange={(e) => update({ custom_video_link: e.target.value })}
                    placeholder="https://zoom.us/j/..."
                    error={errors.custom_video_link}
                  />
                </div>
              )}
            </fieldset>
          )}

          {/* Field 6: Pricing */}
          <fieldset>
            <legend className="text-sm font-medium text-foreground mb-3">Pricing <span className="text-destructive">*</span></legend>
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => update({ is_free: true, price_usd: null, cancellation_policy: "anytime" })}
                className={`rounded-lg border px-6 py-2.5 text-sm font-medium min-h-[44px] transition-colors ${
                  form.is_free ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-secondary"
                }`}
              >
                Free
              </button>
              <button
                type="button"
                onClick={() => update({ is_free: false, cancellation_policy: "up_to_24h" })}
                className={`rounded-lg border px-6 py-2.5 text-sm font-medium min-h-[44px] transition-colors ${
                  !form.is_free ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-secondary"
                }`}
              >
                Paid
              </button>
            </div>
            {form.is_free ? (
              <p className="text-sm text-muted-foreground">Free services are a great way to build your reputation.</p>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={form.price_usd ?? ""}
                    onChange={(e) => update({ price_usd: Number(e.target.value) || null })}
                    className="flex h-11 w-full rounded-lg border border-input bg-background pl-7 pr-3 py-2 text-sm min-h-[44px]"
                    placeholder="0.00"
                  />
                </div>
                {errors.price_usd && <p className="text-sm text-destructive" role="alert">{errors.price_usd}</p>}
                {form.price_usd && form.price_usd >= 5 && (
                  <div className="text-sm text-muted-foreground">
                    Platform fee (10%): ${(form.price_usd * 0.1).toFixed(2)} · You receive: ${(form.price_usd * 0.9).toFixed(2)}
                  </div>
                )}
              </div>
            )}
          </fieldset>

          {/* Field 7: Booking Limit */}
          <Input
            label="Max bookings per week for this service (optional)"
            type="number"
            value={form.max_weekly_bookings ? String(form.max_weekly_bookings) : ""}
            onChange={(e) => update({ max_weekly_bookings: e.target.value ? Number(e.target.value) : null })}
            helperText="Leave blank to use your profile-level limit"
            placeholder="e.g. 5"
          />

          {/* Field 8: Pre-Booking Questions */}
          <fieldset>
            <legend className="text-sm font-medium text-foreground mb-1">Pre-booking questions (optional)</legend>
            <p className="text-sm text-muted-foreground mb-3">These are answered at booking — helps you prepare and filter fit.</p>
            
            {form.pre_booking_questions.length === 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => update({ pre_booking_questions: [...form.pre_booking_questions, { question: q, required: false }] })}
                    className="rounded-full border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary min-h-[36px] transition-colors"
                  >
                    + {q}
                  </button>
                ))}
              </div>
            )}

            {form.pre_booking_questions.map((q, i) => (
              <div key={i} className="flex items-start gap-2 mb-3 rounded-xl border border-border bg-card p-3">
                <GripVertical className="h-4 w-4 text-muted-foreground mt-3 shrink-0" aria-hidden="true" />
                <div className="flex-1 space-y-2">
                  <Input
                    value={q.question}
                    onChange={(e) => {
                      const next = [...form.pre_booking_questions]
                      next[i] = { ...next[i], question: e.target.value }
                      update({ pre_booking_questions: next })
                    }}
                    maxLength={200}
                    placeholder="Your question for the mentee"
                  />
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`req-${i}`}
                      checked={q.required}
                      onCheckedChange={(checked) => {
                        const next = [...form.pre_booking_questions]
                        next[i] = { ...next[i], required: !!checked }
                        update({ pre_booking_questions: next })
                      }}
                    />
                    <label htmlFor={`req-${i}`} className="text-xs text-muted-foreground">Required</label>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => update({ pre_booking_questions: form.pre_booking_questions.filter((_, j) => j !== i) })}
                  aria-label={`Remove question ${i + 1}`}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}

            {form.pre_booking_questions.length < 3 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => update({ pre_booking_questions: [...form.pre_booking_questions, { question: "", required: false }] })}
              >
                <Plus className="h-4 w-4 mr-1" aria-hidden="true" /> Add Question
              </Button>
            )}
          </fieldset>

          {/* Field 9: Cancellation Policy */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">
              Cancellation policy {!form.is_free && <span className="text-destructive">*</span>}
            </label>
            <select
              value={form.cancellation_policy}
              onChange={(e) => update({ cancellation_policy: e.target.value })}
              className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
            >
              {CANCELLATION_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => handleSubmit(true)} loading={submitting} className="sm:flex-1">
              Save as Draft
            </Button>
            <Button variant="primary" onClick={() => handleSubmit(false)} loading={submitting} className="sm:flex-1">
              Publish Service
            </Button>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
