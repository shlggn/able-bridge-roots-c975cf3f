import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useGoalDetail, useGoals } from "@/hooks/useGoals"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Trash2, Plus, ArrowLeft, Calendar } from "lucide-react"
import { toast } from "@/hooks/use-toast"

export default function GoalDetail() {
  const { goalId } = useParams<{ goalId: string }>()
  const navigate = useNavigate()
  const { data: goal, isLoading } = useGoalDetail(goalId)
  const { toggleMilestone, updateGoal, deleteGoal, addMilestone, deleteMilestone } = useGoals()
  const [newMs, setNewMs] = React.useState("")

  if (isLoading || !goal) {
    return <PageLayout><div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">Loading…</div></PageLayout>
  }

  const total = goal.milestones?.length || 0
  const completed = goal.milestones?.filter((m) => m.is_complete).length || 0
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0

  const handleToggle = async (msId: string, currentlyComplete: boolean) => {
    if (currentlyComplete) {
      if (!window.confirm("Mark this as incomplete?")) return
    }
    await toggleMilestone.mutateAsync({ id: msId, is_complete: !currentlyComplete })

    // Check if all milestones now complete
    if (!currentlyComplete && completed + 1 === total) {
      await updateGoal.mutateAsync({ id: goal.id, status: "completed", completed_at: new Date().toISOString() })
      toast({ title: "🎉 Goal achieved!", description: goal.title })
    }
  }

  const handleAddMs = () => {
    if (!newMs.trim()) return
    addMilestone.mutate({
      goal_id: goal.id,
      title: newMs.trim(),
      sort_order: total,
    }, {
      onSuccess: () => setNewMs(""),
    })
  }

  return (
    <PageLayout>
      <Button variant="ghost" size="sm" onClick={() => navigate("/goals")} className="mb-4">
        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Goals
      </Button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground mb-1">{goal.title}</h1>
          <div className="flex items-center gap-2">
            <Badge className={goal.status === "active" ? "bg-success text-white" : goal.status === "completed" ? "bg-primary text-primary-foreground" : ""} variant="secondary">
              {goal.status.charAt(0).toUpperCase() + goal.status.slice(1)}
            </Badge>
            {goal.target_date && (
              <span className={`text-sm flex items-center gap-1 ${new Date(goal.target_date) < new Date() && goal.status !== "completed" ? "text-destructive" : "text-muted-foreground"}`}>
                <Calendar className="h-3 w-3" /> Target: {new Date(goal.target_date).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-6 mb-8">
        <div className="relative h-20 w-20 flex-shrink-0">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 36 36" role="img" aria-label={`${pct}% complete`}>
            <circle cx="18" cy="18" r="15.915" fill="none" stroke="hsl(var(--border))" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.915" fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeDasharray={`${pct}, 100`} strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-foreground">{pct}%</span>
        </div>
        <div>
          <p className="font-medium text-foreground">{completed} of {total} milestones complete</p>
          <Progress value={pct} className="h-2 mt-1 w-48" />
        </div>
      </div>

      {/* Milestones */}
      <div className="space-y-3 mb-8">
        {goal.milestones?.map((ms) => (
          <div key={ms.id} className="flex items-start gap-3 rounded-lg border border-border p-4 bg-background">
            <Checkbox
              checked={ms.is_complete}
              onCheckedChange={() => handleToggle(ms.id, ms.is_complete)}
              className="mt-0.5"
              aria-label={`Mark "${ms.title}" as ${ms.is_complete ? "incomplete" : "complete"}`}
            />
            <div className="flex-1">
              <p className={`text-sm font-medium ${ms.is_complete ? "line-through text-muted-foreground" : "text-foreground"}`}>
                {ms.title}
              </p>
              {ms.due_date && <p className="text-xs text-muted-foreground mt-0.5">Due: {new Date(ms.due_date).toLocaleDateString()}</p>}
              {ms.mentor_comment && (
                <div className="mt-2 rounded-md bg-secondary p-2 text-xs text-secondary-foreground">
                  💬 Mentor note: {ms.mentor_comment}
                </div>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={() => {
              if (window.confirm("Remove this milestone?")) deleteMilestone.mutate(ms.id)
            }} className="text-muted-foreground hover:text-destructive h-8 w-8">
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        ))}

        {total < 10 && (
          <div className="flex gap-2">
            <Input
              placeholder="Add a milestone…"
              value={newMs}
              onChange={(e) => setNewMs(e.target.value)}
              maxLength={100}
              onKeyDown={(e) => e.key === "Enter" && handleAddMs()}
            />
            <Button variant="secondary" size="sm" onClick={handleAddMs} disabled={!newMs.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Settings sidebar-style */}
      <div className="rounded-xl border border-border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="share-toggle">Share with mentors</Label>
          <Switch
            id="share-toggle"
            checked={goal.is_shared_with_mentors}
            onCheckedChange={(checked) => updateGoal.mutate({ id: goal.id, is_shared_with_mentors: checked })}
          />
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate("/discover")}>
          Book a session to help with this goal
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            if (window.confirm("Delete this goal permanently?")) {
              deleteGoal.mutate(goal.id, { onSuccess: () => navigate("/goals") })
            }
          }}
        >
          <Trash2 className="h-4 w-4 mr-1" /> Delete goal
        </Button>
      </div>
    </PageLayout>
  )
}
