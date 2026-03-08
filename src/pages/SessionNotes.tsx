import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "sonner"
import { format } from "date-fns"
import { Save, Plus, Trash2, ArrowLeft, Lock } from "lucide-react"

interface ActionItem {
  id: string
  text: string
  due_date: string | null
  completed: boolean
  added_by: string
}

export default function SessionNotes() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notes, setNotes] = React.useState("")
  const [actionItems, setActionItems] = React.useState<ActionItem[]>([])
  const [locked, setLocked] = React.useState(false)
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [lastSaved, setLastSaved] = React.useState<Date | null>(null)
  const [newItemText, setNewItemText] = React.useState("")
  const [newItemDue, setNewItemDue] = React.useState("")

  React.useEffect(() => {
    if (!bookingId || !user) return
    async function load() {
      setLoading(true)
      const { data } = await supabase
        .from("session_notes")
        .select("*")
        .eq("booking_id", bookingId)
        .single()

      if (data) {
        setNotes(typeof data.notes_content === "object" && data.notes_content !== null ? (data.notes_content as {text?: string}).text || "" : "")
        setActionItems(Array.isArray(data.action_items) ? data.action_items as unknown as ActionItem[] : [])
        setLocked(data.locked)
      }
      setLoading(false)
    }
    load()
  }, [bookingId, user])

  const saveNotes = React.useCallback(async () => {
    if (!bookingId || !user || locked) return
    setSaving(true)

    const payload = {
      booking_id: bookingId,
      notes_content: { text: notes },
      action_items: JSON.parse(JSON.stringify(actionItems)),
      last_edited_by: user.id,
      last_edited_at: new Date().toISOString(),
    }

    const { data: existing } = await supabase.from("session_notes").select("id").eq("booking_id", bookingId).single()

    if (existing) {
      await supabase.from("session_notes").update(payload).eq("booking_id", bookingId)
    } else {
      await supabase.from("session_notes").insert(payload)
    }

    setLastSaved(new Date())
    setSaving(false)
  }, [bookingId, user, notes, actionItems, locked])

  // Autosave every 10 seconds
  React.useEffect(() => {
    if (locked || loading) return
    const interval = setInterval(saveNotes, 10000)
    return () => clearInterval(interval)
  }, [saveNotes, locked, loading])

  const addActionItem = () => {
    if (!newItemText.trim() || !user) return
    const item: ActionItem = {
      id: crypto.randomUUID(),
      text: newItemText.trim(),
      due_date: newItemDue || null,
      completed: false,
      added_by: user.id,
    }
    setActionItems(prev => [...prev, item])
    setNewItemText("")
    setNewItemDue("")
  }

  const toggleItem = (id: string) => {
    setActionItems(prev => prev.map(i => i.id === id ? { ...i, completed: !i.completed } : i))
  }

  const removeItem = (id: string) => {
    setActionItems(prev => prev.filter(i => i.id !== id))
  }

  if (loading) {
    return (
      <PageLayout>
        <div className="max-w-5xl mx-auto space-y-4 animate-pulse">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded-xl" />
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Session Notes</h1>
          {locked && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
              <Lock className="h-3 w-3" /> Locked
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Notes panel */}
          <div className="lg:col-span-3">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-foreground">Notes</h2>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {saving && "Saving…"}
                  {!saving && lastSaved && `Saved ${format(lastSaved, "h:mm a")}`}
                  {!locked && (
                    <Button variant="ghost" size="sm" onClick={saveNotes} disabled={saving}>
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
              <Textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Write your session notes here..."
                className="min-h-[300px] resize-y"
                disabled={locked}
              />
              {locked && (
                <p className="text-xs text-muted-foreground mt-2">
                  Notes locked — session ended more than 48 hours ago.
                </p>
              )}
            </div>
          </div>

          {/* Action items panel */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-sm font-semibold text-foreground mb-3">Action Items</h2>

              {!locked && (
                <div className="space-y-2 mb-4">
                  <Input
                    value={newItemText}
                    onChange={e => setNewItemText(e.target.value)}
                    placeholder="Add an action item..."
                    onKeyDown={e => e.key === "Enter" && addActionItem()}
                  />
                  <div className="flex gap-2">
                    <Input type="date" value={newItemDue} onChange={e => setNewItemDue(e.target.value)} className="flex-1" />
                    <Button size="sm" variant="outline" onClick={addActionItem} disabled={!newItemText.trim()}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {actionItems.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">No action items yet</p>
                )}
                {actionItems.map(item => (
                  <div key={item.id} className={`flex items-start gap-2 p-2 rounded-lg hover:bg-muted/50 ${item.completed ? "opacity-60" : ""}`}>
                    <Checkbox
                      checked={item.completed}
                      onCheckedChange={() => toggleItem(item.id)}
                      disabled={locked}
                      className="mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm text-foreground ${item.completed ? "line-through" : ""}`}>{item.text}</p>
                      {item.due_date && (
                        <p className="text-xs text-muted-foreground">Due {format(new Date(item.due_date + "T12:00:00"), "MMM d")}</p>
                      )}
                    </div>
                    {!locked && (
                      <button onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive p-1 min-h-[28px]" aria-label="Remove">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  )
}
