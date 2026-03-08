
-- Availability slots table
CREATE TABLE public.availability_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  day_of_week int NOT NULL, -- 0=Sunday ... 6=Saturday
  start_time time NOT NULL,
  end_time time NOT NULL,
  buffer_minutes int NOT NULL DEFAULT 0,
  is_recurring boolean NOT NULL DEFAULT true,
  blocked_date date, -- null for recurring, specific date if blocked
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.availability_slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view availability" ON public.availability_slots
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Mentors can insert own slots" ON public.availability_slots
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = mentor_id);

CREATE POLICY "Mentors can update own slots" ON public.availability_slots
  FOR UPDATE TO authenticated USING (auth.uid() = mentor_id);

CREATE POLICY "Mentors can delete own slots" ON public.availability_slots
  FOR DELETE TO authenticated USING (auth.uid() = mentor_id);

-- Bookings table
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id uuid NOT NULL REFERENCES public.profiles(id),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id),
  service_id uuid NOT NULL REFERENCES public.services(id),
  status text NOT NULL DEFAULT 'confirmed',
  scheduled_at timestamptz, -- null for async
  duration_minutes int,
  mentee_timezone text,
  pre_booking_answers jsonb DEFAULT '[]'::jsonb,
  mentee_accessibility_notes text,
  cancellation_reason text,
  cancelled_by uuid,
  cancelled_at timestamptz,
  completed_at timestamptz,
  video_room_url text,
  async_submission_url text,
  async_submission_at timestamptz,
  async_feedback_url text,
  async_feedback_at timestamptz,
  async_feedback_due_at timestamptz,
  payment_status text NOT NULL DEFAULT 'not_required',
  ics_uid text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mentees can view own bookings" ON public.bookings
  FOR SELECT TO authenticated USING (auth.uid() = mentee_id);

CREATE POLICY "Mentors can view own bookings" ON public.bookings
  FOR SELECT TO authenticated USING (auth.uid() = mentor_id);

CREATE POLICY "Mentees can create bookings" ON public.bookings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = mentee_id);

CREATE POLICY "Booking participants can update" ON public.bookings
  FOR UPDATE TO authenticated USING (auth.uid() = mentee_id OR auth.uid() = mentor_id);

-- Session notes table
CREATE TABLE public.session_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid UNIQUE NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  notes_content jsonb DEFAULT '{}'::jsonb,
  action_items jsonb DEFAULT '[]'::jsonb,
  locked boolean NOT NULL DEFAULT false,
  last_edited_by uuid REFERENCES public.profiles(id),
  last_edited_at timestamptz DEFAULT now()
);

ALTER TABLE public.session_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Booking participants can view notes" ON public.session_notes
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.mentee_id = auth.uid() OR b.mentor_id = auth.uid()))
  );

CREATE POLICY "Booking participants can insert notes" ON public.session_notes
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.mentee_id = auth.uid() OR b.mentor_id = auth.uid()))
  );

CREATE POLICY "Booking participants can update notes" ON public.session_notes
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.mentee_id = auth.uid() OR b.mentor_id = auth.uid()))
    AND locked = false
  );

-- Session files storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('session-files', 'session-files', false);

CREATE POLICY "Booking participants can upload files" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'session-files');

CREATE POLICY "Booking participants can view files" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'session-files');

-- Mentor availability settings (buffer, advance notice) stored on mentor_profiles
ALTER TABLE public.mentor_profiles ADD COLUMN IF NOT EXISTS buffer_minutes int DEFAULT 15;
ALTER TABLE public.mentor_profiles ADD COLUMN IF NOT EXISTS advance_notice text DEFAULT '24_hours';
