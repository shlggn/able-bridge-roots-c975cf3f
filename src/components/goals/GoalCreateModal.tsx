import * as React from "react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Target, Briefcase, FileText, Brain, Accessibility, PenTool, Check, Plus, Trash2 } from "lucide-react"
import { useGoals } from "@/hooks/useGoals"
import { toast } from "@/hooks/use-toast"

const templates = [
  { id: "land_job", icon: Target, title: "Land a new job", milestones: ["Update resume", "Apply to 5 roles", "Book interview prep", "Get offer"] },
  { id: "change_careers", icon: Briefcase, title: "Change careers", milestones: ["Research target field", "Connect with mentors", "Update LinkedIn", "Apply"] },
  { id: "improve_resume", icon: FileText, title: "Improve my resume", milestones: ["Book resume review", "Implement feedback", "Final version done"] },
  { id: "build_skill", icon: Brain, title: "Build a new skill", milestones: ["Identify learning resources", "Start learning", "Demonstrate skill"] },
  { id: "workplace_disability", icon: Accessibility, title: "Navigate workplace with disability", milestones: ["Research my rights", "Find disability mentor", "Have HR conversation", "Implement plan"] },
  { id: "blank", icon: PenTool, title: "Start fresh (blank)", milestones: [] },
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GoalCreateModal({ open, onOpenChange }: Props) {
  const { createGoal } = useGoals()
  const [step, setStep] = React.useState(1)
  const [selected, setSelected] = React.useState<string | null>(null)
  const [title, setTitle] = React.useState("")
  const [targetDate, setTargetDate] = React.useState("")
  const [shared, setShared] = React.useState(false)
  const [milestones, setMilestones] = React.useState<{ title: string; due_date: string }[]>([])

  const reset = () => { setStep(1); setSelected(null); setTitle(""); setTargetDate(""); setShared(false); setMilestones([]) }

  const handleSelectTemplate = (id: string) => {
    setSelected(id)
    const tpl = templates.find((t) => t.id === id)!
    setTitle(tpl.title === "Start fresh (blank)" ? "" : tpl.title)
    setMilestones(tpl.milestones.map((m) => ({ title: m, due_date: "" })))
  }

  const handleCreate = async () => {
    try {
      await createGoal.mutateAsync({
        title,
        template_used: selected !== "blank" ? selected || undefined : undefined,
        target_date: targetDate || null,
        is_shared_with_mentors: shared,
        milestones: milestones.filter((m) => m.title.trim()).map((m, i) => ({
          title: m.title,
          due_date: m.due_date || null,
          sort_order: i,
        })),
      })
      toast({ title: "Goal created!" })
      onOpenChange(false)
      reset()
    } catch {
      toast({ title: "Failed to create goal", variant: "destructive" })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle className="sr-only">Create a Goal</DialogTitle>
        <DialogDescription className="sr-only">Create a new goal with milestones</DialogDescription>
        <Progress value={(step / 3) * 100} className="h-1.5 mb-6" />

        {step === 1 && (
          <div>
            <h2 className="text-xl font-bold text-foreground mb-4">What are you working toward?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`text-left rounded-xl border-2 p-4 transition-colors ${
                    selected === tpl.id ? "border-primary bg-secondary" : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <tpl.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                    <span className="font-semibold text-foreground text-sm">{tpl.title}</span>
                    {selected === tpl.id && <Check className="h-4 w-4 text-primary ml-auto" />}
                  </div>
                  <Badge variant="secondary" className="text-xs">{tpl.milestones.length} milestones</Badge>
                </button>
              ))}
            </div>
            <div className="flex justify-end mt-6">
              <Button variant="primary" disabled={!selected} onClick={() => setStep(2)}>Continue →</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-xl font-bold text-foreground mb-4">Tell us about your goal</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="goal-title">Goal title</Label>
                <Input id="goal-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="e.g. Land my dream job" />
              </div>
              <div>
                <Label htmlFor="target-date">Target date (optional)</Label>
                <Input id="target-date" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} min={new Date().toISOString().split("T")[0]} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <Label htmlFor="share-mentors">Share with mentors</Label>
                  <p className="text-xs text-muted-foreground mt-1">Your booked mentors will see your goal and milestones.</p>
                </div>
                <Switch id="share-mentors" checked={shared} onCheckedChange={setShared} />
              </div>
            </div>
            <div className="flex justify-between mt-6">
              <Button variant="ghost" onClick={() => setStep(1)}>← Back</Button>
              <Button variant="primary" disabled={!title.trim()} onClick={() => setStep(3)}>Continue →</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="text-xl font-bold text-foreground mb-1">Break it down into steps</h2>
            <p className="text-sm text-muted-foreground mb-4">Milestones are the smaller steps that get you to your goal.</p>
            <div className="space-y-3 mb-4">
              {milestones.map((ms, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-5 text-center">{i + 1}</span>
                  <Input
                    value={ms.title}
                    onChange={(e) => {
                      const next = [...milestones]
                      next[i] = { ...next[i], title: e.target.value }
                      setMilestones(next)
                    }}
                    placeholder="Milestone title"
                    maxLength={100}
                    className="flex-1"
                  />
                  <Input
                    type="date"
                    value={ms.due_date}
                    onChange={(e) => {
                      const next = [...milestones]
                      next[i] = { ...next[i], due_date: e.target.value }
                      setMilestones(next)
                    }}
                    className="w-36"
                    min={new Date().toISOString().split("T")[0]}
                  />
                  {milestones.length > 1 && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMilestones(milestones.filter((_, j) => j !== i))}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            {milestones.length < 10 && (
              <Button variant="ghost" size="sm" onClick={() => setMilestones([...milestones, { title: "", due_date: "" }])}>
                <Plus className="h-3 w-3 mr-1" /> Add milestone
              </Button>
            )}
            <div className="flex justify-between mt-6">
              <Button variant="ghost" onClick={() => setStep(2)}>← Back</Button>
              <Button
                variant="primary"
                disabled={milestones.filter((m) => m.title.trim()).length === 0 || createGoal.isPending}
                loading={createGoal.isPending}
                onClick={handleCreate}
              >
                Create Goal
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
