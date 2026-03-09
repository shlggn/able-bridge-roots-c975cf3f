-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create user_roles table (following security best practices - roles NOT stored in profiles)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  granted_by uuid REFERENCES auth.users(id),
  granted_at timestamptz DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Policy: only admins can view roles
CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Policy: only admins can insert roles  
CREATE POLICY "Admins can grant roles"
  ON public.user_roles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Policy: only admins can delete roles
CREATE POLICY "Admins can revoke roles"
  ON public.user_roles FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Admin audit logs table
CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES auth.users(id),
  action_type text NOT NULL,
  target_type text, -- user | booking | transaction | review | setting | announcement
  target_id text,
  target_name text,
  old_value jsonb,
  new_value jsonb,
  details text,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on audit logs
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy: admins can insert audit logs
CREATE POLICY "Admins can insert audit logs"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Policy: admins can view audit logs
CREATE POLICY "Admins can view audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- NO UPDATE or DELETE policies - audit log is immutable

-- Platform settings table
CREATE TABLE public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on platform settings
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- Policy: anyone authenticated can view settings (for feature flags)
CREATE POLICY "Authenticated users can view settings"
  ON public.platform_settings FOR SELECT
  TO authenticated
  USING (true);

-- Policy: only admins can update settings
CREATE POLICY "Admins can update settings"
  ON public.platform_settings FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

-- Policy: only admins can insert settings
CREATE POLICY "Admins can insert settings"
  ON public.platform_settings FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed default platform settings
INSERT INTO public.platform_settings (key, value, description) VALUES
  ('commission_rate', '10', 'Platform commission percentage'),
  ('payout_release_hours', '24', 'Hours to wait before releasing mentor payouts'),
  ('featured_mentor_ids', '[]', 'Array of mentor usernames to feature on landing page'),
  ('min_completeness_score', '60', 'Minimum profile completeness to appear in search'),
  ('feature_goals', 'false', 'Enable goals & progress tracking (Phase 2)'),
  ('feature_forums', 'false', 'Enable community forums (Phase 2)'),
  ('feature_gamification', 'false', 'Enable gamification badges (Phase 2)'),
  ('feature_mentor_analytics', 'false', 'Enable mentor analytics dashboard (Phase 2)'),
  ('maintenance_mode', 'false', 'Show maintenance banner to non-admin users'),
  ('maintenance_message', '"AbleBridge is undergoing scheduled maintenance. Please check back soon."', 'Custom maintenance message');

-- Extend moderation_reports table with additional fields
ALTER TABLE public.moderation_reports 
  ADD COLUMN IF NOT EXISTS reported_user_id uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS content_snapshot jsonb,
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS resolution text,
  ADD COLUMN IF NOT EXISTS resolution_notes text,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz;

-- Create admin RLS policies for moderation_reports
CREATE POLICY "Admins can view all reports"
  ON public.moderation_reports FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update reports"
  ON public.moderation_reports FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

-- Add suspended/banned status fields to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS suspended_until timestamptz,
  ADD COLUMN IF NOT EXISTS suspension_reason text,
  ADD COLUMN IF NOT EXISTS last_active_at timestamptz;