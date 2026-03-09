import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import type { ServiceData } from "@/hooks/useServices"

const SESSION_OPTIONS = [2, 3, 4, 5, 6, 8, 10]
const VALIDITY_OPTIONS = [
  { value: "1", label: "1 month" },
  { value: "2", label: "2 months" },
  { value: "3", label: "3 months" },
  { value: "6", label: "6 months" },
  { value: "none", label: "No expiry" },
]

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  services: ServiceData[]
  onSave: (pkg: {
    service_id: string; title: string; description?: string;
    session_count: number; package_price_usd: number; expiry_months?: number | null;
  }) => Promise<any>
}

export function PackageCreateDrawer({ open, onOpenChange, services, onSave }: Props) {
  const [serviceId, setServiceId] = React.useState("")
  const [sessionCount, setSessionCount] = React.useState(3)
  const [price, setPrice] = React.useState("")
  const [validity, setValidity] = React.useState("3")
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [saving, setSaving] = React.useState(false)

  const selectedService = services.find(s => s.id === serviceId)
  const svcPrice = selectedService ? Number(selectedService.price_usd || 0) : 0
  const fullPrice = sessionCount * svcPrice
  const pkgPrice = Number(price) || 0
  const saving$ = fullPrice - pkgPrice
  const savingPct = fullPrice > 0 ? Math.round((saving$ / fullPrice) * 100) : 0
  const fee = Math.round(pkgPrice * 0.10 * 100) / 100
  const net = pkgPrice - fee

  const priceError = pkgPrice > 0 && pkgPrice >= fullPrice
    ? "Package price must be less than the total individual session price"
    : ""

  React.useEffect(() => {
    if (selectedService) {
      setTitle(`${sessionCount}-Session ${selectedService.title} Package`)
    }
  }, [serviceId, sessionCount, selectedService])

  const handleSave = async () => {
    if (!serviceId || !price || priceError) return
    setSaving(true)
    await onSave({
      service_id: serviceId,
      title: title || `${sessionCount}-Session Package`,
      description: description || undefined,
      session_count: sessionCount,
      package_price_usd: pkgPrice,
      expiry_months: validity === "none" ? null : Number(validity),
    })
    setSaving(false)
    onOpenChange(false)
  }

  const activeServices = services.filter(s => s.is_active && !s.is_draft && !s.is_free)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Create Package</DialogTitle></DialogHeader>
        <div className="space-y-5 mt-2">
          <div>
            <Label>Base service *</Label>
            <Select value={serviceId} onValueChange={setServiceId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Select a paid service" /></SelectTrigger>
              <SelectContent>
                {activeServices.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.title} — ${Number(s.price_usd).toFixed(0)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Number of sessions *</Label>
            <Select value={String(sessionCount)} onValueChange={v => setSessionCount(Number(v))}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {SESSION_OPTIONS.map(n => <SelectItem key={n} value={String(n)}>{n} sessions</SelectItem>)}
              </SelectContent>
            </Select>
            {svcPrice > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                Full price: {sessionCount} × ${svcPrice.toFixed(0)} = ${fullPrice.toFixed(0)}
              </p>
            )}
          </div>

          <div>
            <Label>Package price *</Label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input type="number" value={price} onChange={e => setPrice(e.target.value)} className="pl-7" min={1} />
            </div>
            {priceError && <p className="text-xs text-destructive mt-1">{priceError}</p>}
            {pkgPrice > 0 && !priceError && fullPrice > 0 && (
              <div className="text-xs mt-1 space-y-0.5">
                <p className="text-success font-medium">Mentee saves: ${saving$.toFixed(0)} ({savingPct}%)</p>
                <p className="text-muted-foreground">Platform fee (10%): ${fee.toFixed(2)} | You receive: ${net.toFixed(2)}</p>
              </div>
            )}
          </div>

          <div>
            <Label>Sessions must be used within *</Label>
            <Select value={validity} onValueChange={setValidity}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {VALIDITY_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Package title</Label>
            <Input value={title} onChange={e => setTitle(e.target.value.slice(0, 80))} maxLength={80} className="mt-1" />
          </div>

          <div>
            <Label>Description (optional)</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value.slice(0, 300))} maxLength={300} className="mt-1" placeholder="What makes this package a good deal? Who is it for?" rows={3} />
          </div>

          <Button variant="primary" className="w-full" onClick={handleSave} disabled={!serviceId || !price || !!priceError || saving}>
            {saving ? "Saving…" : "Save Package"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
