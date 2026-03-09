
-- Goals table
CREATE TABLE public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  template_used text,
  target_date date,
  status text NOT NULL DEFAULT 'active',
  is_shared_with_mentors boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

-- Mentee can CRUD own goals
CREATE POLICY "Mentees can view own goals" ON public.goals
  FOR SELECT USING (mentee_id = auth.uid());

CREATE POLICY "Mentees can insert own goals" ON public.goals
  FOR INSERT WITH CHECK (mentee_id = auth.uid());

CREATE POLICY "Mentees can update own goals" ON public.goals
  FOR UPDATE USING (mentee_id = auth.uid());

CREATE POLICY "Mentees can delete own goals" ON public.goals
  FOR DELETE USING (mentee_id = auth.uid());

-- Mentors can view shared goals if they have a confirmed booking with the mentee
CREATE POLICY "Mentors can view shared goals" ON public.goals
  FOR SELECT USING (
    is_shared_with_mentors = true
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.mentee_id = goals.mentee_id
        AND b.mentor_id = auth.uid()
        AND b.status IN ('confirmed', 'completed')
    )
  );

-- Milestones table
CREATE TABLE public.milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id uuid NOT NULL REFERENCES public.goals(id) ON DELETE CASCADE,
  title text NOT NULL,
  due_date date,
  is_complete boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  mentor_comment text,
  mentor_id uuid REFERENCES public.profiles(id),
  linked_service_type text,
  sort_order int NOT NULL DEFAULT 0
);

ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;

-- Mentees can CRUD milestones for own goals
CREATE POLICY "Mentees can view own milestones" ON public.milestones
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = milestones.goal_id AND g.mentee_id = auth.uid())
  );

CREATE POLICY "Mentees can insert own milestones" ON public.milestones
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = milestones.goal_id AND g.mentee_id = auth.uid())
  );

CREATE POLICY "Mentees can update own milestones" ON public.milestones
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = milestones.goal_id AND g.mentee_id = auth.uid())
  );

CREATE POLICY "Mentees can delete own milestones" ON public.milestones
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.goals g WHERE g.id = milestones.goal_id AND g.mentee_id = auth.uid())
  );

-- Mentors can view milestones for shared goals
CREATE POLICY "Mentors can view shared milestones" ON public.milestones
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.goals g
      WHERE g.id = milestones.goal_id
        AND g.is_shared_with_mentors = true
        AND EXISTS (
          SELECT 1 FROM public.bookings b
          WHERE b.mentee_id = g.mentee_id
            AND b.mentor_id = auth.uid()
            AND b.status IN ('confirmed', 'completed')
        )
    )
  );

-- Mentors can update mentor_comment on shared milestones
CREATE POLICY "Mentors can comment on shared milestones" ON public.milestones
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.goals g
      WHERE g.id = milestones.goal_id
        AND g.is_shared_with_mentors = true
        AND EXISTS (
          SELECT 1 FROM public.bookings b
          WHERE b.mentee_id = g.mentee_id
            AND b.mentor_id = auth.uid()
            AND b.status IN ('confirmed', 'completed')
        )
    )
  );

-- Goal checkins table
CREATE TABLE public.goal_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL,
  token text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.goal_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mentees can insert own checkins" ON public.goal_checkins
  FOR INSERT WITH CHECK (mentee_id = auth.uid());

CREATE POLICY "Mentees can view own checkins" ON public.goal_checkins
  FOR SELECT USING (mentee_id = auth.uid());

CREATE POLICY "Admins can view all checkins" ON public.goal_checkins
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Updated_at trigger for goals
CREATE TRIGGER trigger_goals_updated_at
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
