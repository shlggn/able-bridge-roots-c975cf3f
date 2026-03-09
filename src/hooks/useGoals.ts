import * as React from "react"
import { supabase } from "@/integrations/supabase/client"
import { useAuth } from "@/contexts/AuthContext"
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query"

export interface Milestone {
  id: string
  goal_id: string
  title: string
  due_date: string | null
  is_complete: boolean
  completed_at: string | null
  mentor_comment: string | null
  mentor_id: string | null
  linked_service_type: string | null
  sort_order: number
}

export interface Goal {
  id: string
  mentee_id: string
  title: string
  template_used: string | null
  target_date: string | null
  status: string
  is_shared_with_mentors: boolean
  completed_at: string | null
  created_at: string
  updated_at: string
  milestones?: Milestone[]
}

export function useGoals() {
  const { user } = useAuth()
  const qc = useQueryClient()

  const goalsQuery = useQuery({
    queryKey: ["goals", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("mentee_id", user!.id)
        .order("created_at", { ascending: false })
      if (error) throw error
      // Fetch milestones for all goals
      const goalIds = (data || []).map((g: any) => g.id)
      let milestones: any[] = []
      if (goalIds.length > 0) {
        const { data: ms } = await supabase
          .from("milestones")
          .select("*")
          .in("goal_id", goalIds)
          .order("sort_order", { ascending: true })
        milestones = ms || []
      }
      return (data || []).map((g: any) => ({
        ...g,
        milestones: milestones.filter((m: any) => m.goal_id === g.id),
      })) as Goal[]
    },
    enabled: !!user,
  })

  const createGoal = useMutation({
    mutationFn: async (payload: {
      title: string
      template_used?: string
      target_date?: string | null
      is_shared_with_mentors: boolean
      milestones: { title: string; due_date?: string | null; linked_service_type?: string | null; sort_order: number }[]
    }) => {
      const { data: goal, error } = await supabase
        .from("goals")
        .insert({
          mentee_id: user!.id,
          title: payload.title,
          template_used: payload.template_used || null,
          target_date: payload.target_date || null,
          is_shared_with_mentors: payload.is_shared_with_mentors,
        })
        .select()
        .single()
      if (error) throw error

      if (payload.milestones.length > 0) {
        const { error: msError } = await supabase
          .from("milestones")
          .insert(
            payload.milestones.map((m) => ({
              goal_id: goal.id,
              title: m.title,
              due_date: m.due_date || null,
              linked_service_type: m.linked_service_type || null,
              sort_order: m.sort_order,
            }))
          )
        if (msError) throw msError
      }
      return goal
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  const updateGoal = useMutation({
    mutationFn: async (payload: { id: string } & Partial<Pick<Goal, "title" | "status" | "target_date" | "is_shared_with_mentors" | "completed_at">>) => {
      const { id, ...updates } = payload
      const { error } = await supabase.from("goals").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  const deleteGoal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("goals").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  const toggleMilestone = useMutation({
    mutationFn: async (payload: { id: string; is_complete: boolean }) => {
      const { error } = await supabase
        .from("milestones")
        .update({
          is_complete: payload.is_complete,
          completed_at: payload.is_complete ? new Date().toISOString() : null,
        })
        .eq("id", payload.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  const updateMilestone = useMutation({
    mutationFn: async (payload: { id: string } & Partial<Milestone>) => {
      const { id, ...updates } = payload
      const { error } = await supabase.from("milestones").update(updates).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  const deleteMilestone = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("milestones").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  const addMilestone = useMutation({
    mutationFn: async (payload: { goal_id: string; title: string; due_date?: string | null; linked_service_type?: string | null; sort_order: number }) => {
      const { error } = await supabase.from("milestones").insert(payload)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  })

  return {
    goals: goalsQuery.data || [],
    isLoading: goalsQuery.isLoading,
    createGoal,
    updateGoal,
    deleteGoal,
    toggleMilestone,
    updateMilestone,
    deleteMilestone,
    addMilestone,
  }
}

export function useGoalDetail(goalId: string | undefined) {
  const { user } = useAuth()

  return useQuery({
    queryKey: ["goal", goalId],
    queryFn: async () => {
      const { data: goal, error } = await supabase
        .from("goals")
        .select("*")
        .eq("id", goalId!)
        .single()
      if (error) throw error
      const { data: milestones } = await supabase
        .from("milestones")
        .select("*")
        .eq("goal_id", goalId!)
        .order("sort_order", { ascending: true })
      return { ...goal, milestones: milestones || [] } as Goal
    },
    enabled: !!goalId && !!user,
  })
}
