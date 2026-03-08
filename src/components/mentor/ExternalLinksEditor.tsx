import * as React from "react"
import { Plus, Trash2, GripVertical, ExternalLink } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import type { ExternalLink as LinkType } from "@/hooks/useMentorProfile"

const PLATFORMS = [
  "LinkedIn", "GitHub", "Dribbble", "Behance", "Google Scholar",
  "Portfolio / Personal Website", "Twitter / X", "YouTube",
  "Medium", "Substack", "Other",
]

interface Props {
  links: LinkType[]
  onChange: (links: LinkType[]) => void
}

export function ExternalLinksEditor({ links, onChange }: Props) {
  const update = (index: number, patch: Partial<LinkType>) => {
    const next = links.map((l, i) => (i === index ? { ...l, ...patch } : l))
    onChange(next)
  }

  const add = () => {
    if (links.length >= 8) return
    onChange([...links, { platform: "LinkedIn", url: "", display_order: links.length }])
  }

  const remove = (index: number) => {
    onChange(links.filter((_, i) => i !== index))
  }

  const validateUrl = (url: string) => {
    if (!url) return undefined
    if (!url.startsWith("https://")) return "Please enter a valid URL starting with https://"
    return undefined
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground">Let mentees see your work</label>
        <p className="text-sm text-muted-foreground mt-0.5">Link your professional profiles so mentees can verify your expertise</p>
      </div>
      {links.map((link, i) => (
        <div key={i} className="flex items-start gap-2 rounded-xl border border-border bg-card p-3">
          <GripVertical className="h-4 w-4 text-muted-foreground mt-3 shrink-0" aria-hidden="true" />
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-foreground">Platform</label>
              <select
                value={link.platform}
                onChange={(e) => update(i, { platform: e.target.value })}
                className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
              >
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <Input
              label="URL"
              value={link.url}
              onChange={(e) => update(i, { url: e.target.value })}
              error={validateUrl(link.url)}
              placeholder="https://..."
            />
          </div>
          <Button variant="ghost" size="sm" onClick={() => remove(i)} className="mt-6" aria-label={`Remove ${link.platform} link`}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
      {links.length < 8 && (
        <Button variant="secondary" onClick={add}>
          <Plus className="h-4 w-4 mr-1" aria-hidden="true" /> Add Link
        </Button>
      )}
    </div>
  )
}
