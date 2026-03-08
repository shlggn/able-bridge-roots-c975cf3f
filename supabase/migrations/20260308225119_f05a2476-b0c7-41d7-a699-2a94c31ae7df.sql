
-- Create mentor_profiles table
CREATE TABLE public.mentor_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  headline text,
  bio text,
  community_statement text,
  avatar_url text,
  location text,
  timezone text,
  languages text[],
  work_experience jsonb DEFAULT '[]'::jsonb,
  linkedin_import_data jsonb,
  accessibility_offerings text[],
  max_weekly_bookings int DEFAULT 5,
  response_time text DEFAULT 'within_24h',
  mentorship_style text,
  mentee_preference text,
  verified boolean DEFAULT false,
  completeness_score int DEFAULT 0,
  total_sessions int DEFAULT 0,
  average_rating float,
  review_count int DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create external_profile_links table
CREATE TABLE public.external_profile_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE NOT NULL,
  platform text NOT NULL,
  url text NOT NULL,
  display_order int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.mentor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_profile_links ENABLE ROW LEVEL SECURITY;

-- RLS for mentor_profiles: anyone authenticated can SELECT, own row for write
CREATE POLICY "Anyone can view mentor profiles" ON public.mentor_profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Mentors can insert own profile" ON public.mentor_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Mentors can update own profile" ON public.mentor_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Mentors can delete own profile" ON public.mentor_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Public read for mentor profiles (for public profile pages)
CREATE POLICY "Anyone can view mentor profiles publicly" ON public.mentor_profiles FOR SELECT TO anon USING (true);

-- RLS for external_profile_links
CREATE POLICY "Anyone can view external links" ON public.external_profile_links FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone can view external links publicly" ON public.external_profile_links FOR SELECT TO anon USING (true);
CREATE POLICY "Mentors can insert own links" ON public.external_profile_links FOR INSERT TO authenticated WITH CHECK (auth.uid() = mentor_id);
CREATE POLICY "Mentors can update own links" ON public.external_profile_links FOR UPDATE TO authenticated USING (auth.uid() = mentor_id);
CREATE POLICY "Mentors can delete own links" ON public.external_profile_links FOR DELETE TO authenticated USING (auth.uid() = mentor_id);

-- Create avatars storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);

-- Storage RLS for avatars bucket
CREATE POLICY "Anyone can view avatars" ON storage.objects FOR SELECT TO public USING (bucket_id = 'avatars');
CREATE POLICY "Authenticated users can upload avatars" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "Users can update own avatars" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars');
CREATE POLICY "Users can delete own avatars" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars');

-- Trigger for updated_at on mentor_profiles
CREATE TRIGGER update_mentor_profiles_updated_at
  BEFORE UPDATE ON public.mentor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Completeness score calculation function
CREATE OR REPLACE FUNCTION public.calculate_mentor_completeness()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  score int := 0;
BEGIN
  IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url != '' THEN score := score + 15; END IF;
  IF NEW.headline IS NOT NULL AND NEW.headline != '' THEN score := score + 10; END IF;
  IF NEW.bio IS NOT NULL AND NEW.bio != '' THEN score := score + 15; END IF;
  IF NEW.community_statement IS NOT NULL AND NEW.community_statement != '' THEN score := score + 20; END IF;
  IF NEW.work_experience IS NOT NULL AND jsonb_array_length(NEW.work_experience) > 0 THEN score := score + 15; END IF;
  IF NEW.timezone IS NOT NULL AND NEW.timezone != '' THEN score := score + 5; END IF;
  IF NEW.languages IS NOT NULL AND array_length(NEW.languages, 1) > 0 THEN score := score + 10; END IF;
  -- External links checked separately via count
  IF EXISTS (SELECT 1 FROM public.external_profile_links WHERE mentor_id = NEW.user_id) THEN score := score + 10; END IF;
  NEW.completeness_score := score;
  RETURN NEW;
END;
$$;

CREATE TRIGGER calculate_mentor_completeness_trigger
  BEFORE INSERT OR UPDATE ON public.mentor_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.calculate_mentor_completeness();
