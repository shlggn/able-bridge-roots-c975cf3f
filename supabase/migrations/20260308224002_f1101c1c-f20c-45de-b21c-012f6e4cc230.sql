
-- Create profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'mentee' CHECK (role IN ('mentee', 'mentor', 'both', 'admin')),
  full_name text,
  avatar_url text,
  bio text,
  onboarding_complete boolean DEFAULT false,
  goals text[],
  experience_level text,
  disability_types text[],
  disability_visibility text DEFAULT 'private' CHECK (disability_visibility IN ('private', 'mentors', 'public')),
  communication_prefs text[],
  expertise_areas text[],
  disability_connection text,
  disability_statement text,
  mentorship_style text,
  mentee_preference text,
  professional_headline text,
  job_title text,
  company text,
  years_experience text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create accessibility_settings table
CREATE TABLE public.accessibility_settings (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  font_scale float DEFAULT 1.0,
  high_contrast boolean DEFAULT false,
  dyslexia_font boolean DEFAULT false,
  reduced_motion boolean DEFAULT false,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.accessibility_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own accessibility settings" ON public.accessibility_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own accessibility settings" ON public.accessibility_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own accessibility settings" ON public.accessibility_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Create onboarding_responses table
CREATE TABLE public.onboarding_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  step int NOT NULL,
  response jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.onboarding_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own onboarding responses" ON public.onboarding_responses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own onboarding responses" ON public.onboarding_responses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own onboarding responses" ON public.onboarding_responses
  FOR UPDATE USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update timestamp function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_accessibility_settings_updated_at
  BEFORE UPDATE ON public.accessibility_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
