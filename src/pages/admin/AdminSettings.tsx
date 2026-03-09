import * as React from "react"
import { useAdmin } from "@/hooks/useAdmin"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { Save, AlertTriangle } from "lucide-react"

interface Setting {
  key: string
  value: any
  description: string | null
}

export default function AdminSettings() {
  const { adminCall } = useAdmin()
  const [settings, setSettings] = React.useState<Setting[]>([])
  const [loading, setLoading] = React.useState(true)
  const [localValues, setLocalValues] = React.useState<Record<string, any>>({})
  const [confirmKey, setConfirmKey] = React.useState<string | null>(null)

  React.useEffect(() => {
    async function load() {
      const res = await adminCall("get_settings")
      const s = res.settings || []
      setSettings(s)
      const vals: Record<string, any> = {}
      for (const setting of s) {
        vals[setting.key] = typeof setting.value === "string" ? setting.value : JSON.stringify(setting.value)
      }
      setLocalValues(vals)
      setLoading(false)
    }
    load()
  }, [adminCall])

  const handleSave = async (key: string) => {
    let value = localValues[key]
    // Parse JSON values
    try { value = JSON.parse(value) } catch { /* keep as string */ }
    await adminCall("update_setting", { key, value })
    toast.success(`${key} updated`)
    setConfirmKey(null)
  }

  const isSensitive = (key: string) => ["commission_rate", "maintenance_mode"].includes(key)

  const saveOrConfirm = (key: string) => {
    if (isSensitive(key)) { setConfirmKey(key); return }
    handleSave(key)
  }

  if (loading) return <div className="space-y-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>

  const featureFlags = settings.filter(s => s.key.startsWith("feature_"))
  const otherSettings = settings.filter(s => !s.key.startsWith("feature_") && s.key !== "maintenance_mode" && s.key !== "maintenance_message")
  const maintenance = settings.filter(s => s.key === "maintenance_mode" || s.key === "maintenance_message")

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Core settings */}
      {otherSettings.map(s => (
        <Card key={s.key}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{s.key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</CardTitle>
            {s.description && <CardDescription className="text-xs">{s.description}</CardDescription>}
          </CardHeader>
          <CardContent className="flex items-center gap-3">
            {s.key === "min_completeness_score" ? (
              <div className="flex-1 flex items-center gap-3">
                <Slider
                  value={[Number(localValues[s.key]) || 60]}
                  onValueChange={v => setLocalValues(p => ({ ...p, [s.key]: String(v[0]) }))}
                  min={0} max={100} step={5}
                  className="flex-1"
                />
                <span className="text-sm font-medium text-foreground w-10 text-right">{localValues[s.key]}%</span>
              </div>
            ) : (
              <Input
                value={localValues[s.key] || ""}
                onChange={e => setLocalValues(p => ({ ...p, [s.key]: e.target.value }))}
                className="flex-1"
              />
            )}
            <Button size="sm" variant="outline" onClick={() => saveOrConfirm(s.key)}>
              <Save className="h-3.5 w-3.5 mr-1" /> Save
            </Button>
          </CardContent>
          {s.key === "commission_rate" && (
            <div className="px-6 pb-4">
              <p className="text-xs text-[hsl(var(--color-warning))] flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> This affects all future transactions. Existing bookings are unaffected.
              </p>
            </div>
          )}
        </Card>
      ))}

      {/* Feature flags */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Feature Flags</CardTitle>
          <CardDescription className="text-xs">Toggle upcoming features on/off</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {featureFlags.map(s => (
            <div key={s.key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{s.key.replace("feature_", "").replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</p>
                {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
              </div>
              <Switch
                checked={localValues[s.key] === "true" || localValues[s.key] === true}
                onCheckedChange={checked => {
                  setLocalValues(p => ({ ...p, [s.key]: String(checked) }))
                  adminCall("update_setting", { key: s.key, value: checked }).then(() => toast.success(`${s.key} updated`))
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Maintenance mode */}
      <Card className="border-[hsl(var(--color-warning))]/30">
        <CardHeader>
          <CardTitle className="text-sm">Maintenance Mode</CardTitle>
          <CardDescription className="text-xs">Show maintenance banner to all non-admin users</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">Enabled</span>
            <Switch
              checked={localValues["maintenance_mode"] === "true" || localValues["maintenance_mode"] === true}
              onCheckedChange={checked => {
                setConfirmKey("maintenance_mode")
                setLocalValues(p => ({ ...p, maintenance_mode: String(checked) }))
              }}
            />
          </div>
          <Textarea
            value={(localValues["maintenance_message"] || "").replace(/^"|"$/g, "")}
            onChange={e => setLocalValues(p => ({ ...p, maintenance_message: e.target.value }))}
            placeholder="Maintenance message..."
            className="min-h-[60px]"
          />
          <Button size="sm" variant="outline" onClick={() => saveOrConfirm("maintenance_message")}>
            <Save className="h-3.5 w-3.5 mr-1" /> Save Message
          </Button>
        </CardContent>
      </Card>

      {/* Confirm dialog */}
      <Dialog open={!!confirmKey} onOpenChange={() => setConfirmKey(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirm Change</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to update <strong>{confirmKey}</strong>? This change will take effect immediately.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmKey(null)}>Cancel</Button>
            <Button onClick={() => confirmKey && handleSave(confirmKey)}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
