import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useFeatureFlag } from "@/hooks/useFeatureFlag"
import { useGoals, Goal } from "@/hooks/useGoals"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Target, Plus, Pause, Play, Trash2, Eye } from "lucide-react"
import { GoalCreateModal } from "@/components/goals/GoalCreateModal"
import { toast } from "@/hooks/use-toast"

export default function Goals() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const featureEnabled = useFeatureFlag("feature_goals")
  const { goals, isLoading, updateGoal, deleteGoal } = useGoals()
  const [createOpen, setCreateOpen] = React.useState(false)

  React.useEffect(() => {
    if (featureEnabled === false) navigate("/discover", { replace: true })
  }, [featureEnabled, navigate])

  if (featureEnabled === null || featureEnabled === false) {
    return <PageLayout><div className="flex min-h-[50vh] items-center justify-center"><span className="text-muted-foreground">Loading…</span></div></PageLayout>
  }

  const handlePauseResume = (goal: Goal) => {
    const newStatus = goal.status === "active" ? "paused" : "active"
    updateGoal.mutate({ id: goal.id, status: newStatus })
  }

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this goal? This cannot be undone.")) {
      deleteGoal.mutate(id, {
        onSuccess: () => toast({ title: "Goal deleted" }),
      })
    }
  }

  const statusColor = (s: string) => {
    if (s === "active") return "bg-success"
    if (s === "completed") return "bg-primary"
    return "bg-muted-foreground"
  }

  const statusBadge = (s: string) => {
    if (s === "active") return <Badge className="bg-success text-white">Active</Badge>
    if (s === "completed") return <Badge className="bg-primary text-primary-foreground">Completed</Badge>
    return <Badge variant="secondary">Paused</Badge>
  }

  return (
    <PageLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-extrabold text-foreground">Your Goals</h1>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add a Goal
        </Button>
      </div>

      {isLoading ? (
        <div className="text-muted-foreground text-center py-16">Loading goals…</div>
      ) : goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Target className="h-12 w-12 text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">Set your first goal</h2>
          <p className="text-muted-foreground mb-6 max-w-md">Goals help you stay focused and let your mentor track your progress.</p>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>Add My First Goal</Button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const total = goal.milestones?.length || 0
            const completed = goal.milestones?.filter((m) => m.is_complete).length || 0
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0
            const nextMilestone = goal.milestones?.find((m) => !m.is_complete)

            return (
              <div key={goal.id} className="relative rounded-xl border border-border bg-background overflow-hidden flex">
                <div className={`w-1.5 flex-shrink-0 ${statusColor(goal.status)}`} />
                <div className="flex-1 p-5">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-foreground">{goal.title}</h3>
                    {statusBadge(goal.status)}
                  </div>
                  <Progress value={pct} className="h-2 mb-1" />
                  <p className="text-xs text-muted-foreground mb-3">{completed} of {total} milestones complete</p>
                  {nextMilestone && (
                    <p className="text-xs text-muted-foreground mb-3">
                      Next: {nextMilestone.title}{nextMilestone.due_date ? ` — due ${new Date(nextMilestone.due_date).toLocaleDateString()}` : ""}
                    </p>
                  )}
                  {goal.is_shared_with_mentors && (
                    <Badge variant="secondary" className="text-xs mb-3"><Eye className="h-3 w-3 mr-1" />Shared</Badge>
                  )}
                  <div className="flex gap-2 flex-wrap">
                    <Button variant="secondary" size="sm" onClick={() => navigate(`/goals/${goal.id}`)}>View & Edit</Button>
                    {goal.status !== "completed" && (
                      <Button variant="ghost" size="sm" onClick={() => handlePauseResume(goal)}>
                        {goal.status === "active" ? <><Pause className="h-3 w-3 mr-1" />Pause</> : <><Play className="h-3 w-3 mr-1" />Resume</>}
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(goal.id)} className="text-destructive hover:text-destructive">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <GoalCreateModal open={createOpen} onOpenChange={setCreateOpen} />
    </PageLayout>
  )
}
