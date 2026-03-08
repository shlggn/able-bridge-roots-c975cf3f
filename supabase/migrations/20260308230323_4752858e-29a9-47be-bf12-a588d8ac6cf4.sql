
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  delivery_format text NOT NULL,
  duration_minutes int,
  async_turnaround_days int,
  video_setup text,
  custom_video_link text,
  is_free boolean NOT NULL DEFAULT true,
  price_usd numeric(8,2),
  max_weekly_bookings int,
  pre_booking_questions jsonb DEFAULT '[]'::jsonb,
  cancellation_policy text NOT NULL DEFAULT 'up_to_24h',
  is_active boolean DEFAULT false,
  is_draft boolean DEFAULT true,
  booking_count int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read active non-draft services
CREATE POLICY "Anyone can view active services" ON public.services
  FOR SELECT TO authenticated
  USING (is_active = true AND is_draft = false);

-- Anon can also view active services (public profile)
CREATE POLICY "Anon can view active services" ON public.services
  FOR SELECT TO anon
  USING (is_active = true AND is_draft = false);

-- Mentors can read all their own services (including drafts)
CREATE POLICY "Mentors can view own services" ON public.services
  FOR SELECT TO authenticated
  USING (auth.uid() = mentor_id);

-- Write policies
CREATE POLICY "Mentors can insert own services" ON public.services
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = mentor_id);

CREATE POLICY "Mentors can update own services" ON public.services
  FOR UPDATE TO authenticated
  USING (auth.uid() = mentor_id);

CREATE POLICY "Mentors can delete own services" ON public.services
  FOR DELETE TO authenticated
  USING (auth.uid() = mentor_id);

-- Updated_at trigger
CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
