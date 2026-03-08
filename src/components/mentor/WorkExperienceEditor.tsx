import * as React from "react"
import { Plus, GripVertical, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import type { WorkExperience } from "@/hooks/useMentorProfile"

interface Props {
  entries: WorkExperience[]
  onChange: (entries: WorkExperience[]) => void
}

const currentYear = new Date().getFullYear()
const years = Array.from({ length: currentYear - 1970 + 1 }, (_, i) => currentYear - i)

export function WorkExperienceEditor({ entries, onChange }: Props) {
  const update = (index: number, patch: Partial<WorkExperience>) => {
    const next = entries.map((e, i) => (i === index ? { ...e, ...patch } : e))
    onChange(next)
  }

  const add = () => {
    if (entries.length >= 5) return
    onChange([...entries, { title: "", company: "", start_year: currentYear, end_year: null, description: "" }])
  }

  const remove = (index: number) => {
    onChange(entries.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-foreground">Work experience</label>
      {entries.map((entry, i) => (
        <div key={i} className="rounded-xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GripVertical className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm font-medium text-muted-foreground">Role {i + 1}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => remove(i)} aria-label={`Remove role ${i + 1}`}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Job title"
              required
              value={entry.title}
              onChange={(e) => update(i, { title: e.target.value })}
              placeholder="e.g. Senior Engineer"
            />
            <Input
              label="Company"
              required
              value={entry.company}
              onChange={(e) => update(i, { company: e.target.value })}
              placeholder="e.g. Google"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">Start year</label>
              <select
                value={entry.start_year}
                onChange={(e) => update(i, { start_year: Number(e.target.value) })}
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
              >
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">End year</label>
              <select
                value={entry.end_year ?? ""}
                onChange={(e) => update(i, { end_year: e.target.value ? Number(e.target.value) : null })}
                disabled={entry.end_year === null}
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px] disabled:opacity-50"
              >
                <option value="">Present</option>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 min-h-[44px]">
              <Checkbox
                id={`present-${i}`}
                checked={entry.end_year === null}
                onCheckedChange={(checked) => update(i, { end_year: checked ? null : currentYear })}
              />
              <label htmlFor={`present-${i}`} className="text-sm text-foreground">Present</label>
            </div>
          </div>
          <Textarea
            label="Description (optional)"
            value={entry.description}
            onChange={(e) => update(i, { description: e.target.value })}
            maxLength={200}
            showCount
            placeholder="Brief description of your role"
          />
        </div>
      ))}
      {entries.length < 5 && (
        <Button variant="secondary" onClick={add} className="w-full">
          <Plus className="h-4 w-4 mr-1" aria-hidden="true" /> Add another role
        </Button>
      )}
    </div>
  )
}
