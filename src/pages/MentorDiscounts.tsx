import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/EmptyState"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useDiscountCodes, type DiscountCode } from "@/hooks/useDiscountCodes"
import { useServices } from "@/hooks/useServices"
import { Plus, Copy, Tag, Trash2, Ban } from "lucide-react"
import { toast } from "sonner"

function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
}

function StatusBadge({ code }: { code: DiscountCode }) {
  if (!code.is_active) return <Badge variant="outline" className="text-muted-foreground">Disabled</Badge>
  if (code.expires_at && new Date(code.expires_at) < new Date()) return <Badge variant="outline" className="text-muted-foreground">Expired</Badge>
  if (code.max_uses && code.uses_count >= code.max_uses) return <Badge className="bg-warning text-primary-foreground">Limit reached</Badge>
  return <Badge className="bg-success text-primary-foreground">Active</Badge>
}

export default function MentorDiscounts() {
  const { codes, loading, createCode, toggleCode, deleteCode } = useDiscountCodes()
  const { services } = useServices()
  const [open, setOpen] = React.useState(false)

  // Form state
  const [code, setCode] = React.useState(generateCode())
  const [discountType, setDiscountType] = React.useState<"percentage" | "fixed">("percentage")
  const [discountValue, setDiscountValue] = React.useState("")
  const [appliesTo, setAppliesTo] = React.useState<"all" | "specific">("all")
  const [serviceId, setServiceId] = React.useState("")
  const [limitTotal, setLimitTotal] = React.useState(false)
  const [maxUses, setMaxUses] = React.useState("")
  const [limitPerMentee, setLimitPerMentee] = React.useState(false)
  const [perMenteeLimit, setPerMenteeLimit] = React.useState("")
  const [expiresAt, setExpiresAt] = React.useState("")

  const resetForm = () => {
    setCode(generateCode())
    setDiscountType("percentage")
    setDiscountValue("")
    setAppliesTo("all")
    setServiceId("")
    setLimitTotal(false)
    setMaxUses("")
    setLimitPerMentee(false)
    setPerMenteeLimit("")
    setExpiresAt("")
  }

  const handleCreate = async () => {
    if (!code.trim() || !discountValue) return
    const val = Number(discountValue)
    if (discountType === "percentage" && (val < 1 || val > 100)) {
      toast.error("Percentage must be 1–100"); return
    }
    if (discountType === "fixed" && val < 1) {
      toast.error("Amount must be at least $1"); return
    }

    const result = await createCode({
      code: code.toUpperCase().trim(),
      discount_type: discountType,
      discount_value: val,
      service_id: appliesTo === "specific" ? serviceId : null,
      max_uses: limitTotal ? Number(maxUses) || null : null,
      per_mentee_limit: limitPerMentee ? Number(perMenteeLimit) || null : null,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
      is_active: true,
    })
    if (result) {
      setOpen(false)
      resetForm()
    }
  }

  const copyCode = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied!")
  }

  if (loading) {
    return (
      <PageLayout>
        <Skeleton className="h-10 w-48 mb-4" />
        <Skeleton className="h-64" />
      </PageLayout>
    )
  }

  const activeServices = services.filter(s => s.is_active && !s.is_draft)

  return (
    <PageLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Discount Codes</h1>
        <Dialog open={open} onOpenChange={o => { setOpen(o); if (o) resetForm() }}>
          <DialogTrigger asChild>
            <Button variant="primary"><Plus className="h-4 w-4 mr-1" /> Create Code</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Create Discount Code</DialogTitle></DialogHeader>
            <div className="space-y-5 mt-2">
              {/* Code */}
              <div>
                <Label>Code</Label>
                <div className="flex gap-2 mt-1">
                  <Input value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20))} maxLength={20} />
                  <Button variant="outline" size="sm" onClick={() => setCode(generateCode())}>Random</Button>
                </div>
              </div>

              {/* Discount type */}
              <div>
                <Label>Discount type</Label>
                <RadioGroup value={discountType} onValueChange={v => setDiscountType(v as any)} className="flex gap-4 mt-1">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="percentage" id="pct" /><Label htmlFor="pct">Percentage off</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="fixed" id="fix" /><Label htmlFor="fix">Fixed amount off</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Amount */}
              <div>
                <Label>Discount amount</Label>
                <div className="relative mt-1">
                  {discountType === "fixed" && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>}
                  <Input
                    type="number"
                    value={discountValue}
                    onChange={e => setDiscountValue(e.target.value)}
                    className={discountType === "fixed" ? "pl-7" : ""}
                    min={1}
                    max={discountType === "percentage" ? 100 : undefined}
                  />
                  {discountType === "percentage" && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>}
                </div>
              </div>

              {/* Applies to */}
              <div>
                <Label>Applies to</Label>
                <RadioGroup value={appliesTo} onValueChange={v => setAppliesTo(v as any)} className="flex gap-4 mt-1">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="all" id="all-svc" /><Label htmlFor="all-svc">All services</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="specific" id="spec-svc" /><Label htmlFor="spec-svc">Specific service</Label>
                  </div>
                </RadioGroup>
                {appliesTo === "specific" && (
                  <Select value={serviceId} onValueChange={setServiceId}>
                    <SelectTrigger className="mt-2"><SelectValue placeholder="Select service" /></SelectTrigger>
                    <SelectContent>
                      {activeServices.map(s => <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Limits */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Limit total uses</Label>
                  <Switch checked={limitTotal} onCheckedChange={setLimitTotal} />
                </div>
                {limitTotal && <Input type="number" min={1} value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="Max uses" />}

                <div className="flex items-center justify-between">
                  <Label>Limit per mentee</Label>
                  <Switch checked={limitPerMentee} onCheckedChange={setLimitPerMentee} />
                </div>
                {limitPerMentee && <Input type="number" min={1} max={5} value={perMenteeLimit} onChange={e => setPerMenteeLimit(e.target.value)} placeholder="Max per mentee" />}
              </div>

              {/* Expiry */}
              <div>
                <Label>Expiry date (optional)</Label>
                <Input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} className="mt-1" min={new Date().toISOString().split("T")[0]} />
              </div>

              <Button variant="primary" className="w-full" onClick={handleCreate} disabled={!code.trim() || !discountValue}>
                Create Code
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {codes.length === 0 ? (
        <EmptyState
          icon={Tag}
          heading="No discount codes yet"
          description="Create discount codes to share with specific mentees or communities."
          actionLabel="Create Code"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead className="hidden sm:table-cell">Uses</TableHead>
                <TableHead className="hidden md:table-cell">Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {codes.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-semibold">{c.code}</TableCell>
                  <TableCell>
                    {c.discount_type === "percentage" ? `${c.discount_value}%` : `$${Number(c.discount_value).toFixed(0)}`}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {c.uses_count}{c.max_uses ? ` / ${c.max_uses}` : ""}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {c.expires_at ? new Date(c.expires_at).toLocaleDateString() : "Never"}
                  </TableCell>
                  <TableCell><StatusBadge code={c} /></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => copyCode(c.code)} aria-label="Copy code">
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleCode(c.id, !c.is_active)} aria-label={c.is_active ? "Disable" : "Enable"}>
                        <Ban className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" aria-label="Delete code"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete code?</AlertDialogTitle>
                            <AlertDialogDescription>This will permanently delete "{c.code}".</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteCode(c.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </PageLayout>
  )
}
