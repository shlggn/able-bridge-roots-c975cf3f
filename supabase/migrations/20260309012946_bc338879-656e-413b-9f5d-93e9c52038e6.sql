
-- Service packages
CREATE TABLE public.service_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id),
  title text NOT NULL,
  description text,
  session_count int NOT NULL,
  package_price_usd numeric(8,2) NOT NULL,
  expiry_months int,
  is_active boolean DEFAULT true,
  booking_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.service_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view active packages" ON public.service_packages
  FOR SELECT USING (is_active = true);
CREATE POLICY "Mentors can view own packages" ON public.service_packages
  FOR SELECT USING (auth.uid() = mentor_id);
CREATE POLICY "Mentors can insert own packages" ON public.service_packages
  FOR INSERT WITH CHECK (auth.uid() = mentor_id);
CREATE POLICY "Mentors can update own packages" ON public.service_packages
  FOR UPDATE USING (auth.uid() = mentor_id);
CREATE POLICY "Mentors can delete own packages" ON public.service_packages
  FOR DELETE USING (auth.uid() = mentor_id);

-- Package credits
CREATE TABLE public.package_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id uuid NOT NULL REFERENCES public.service_packages(id),
  transaction_id uuid REFERENCES public.transactions(id),
  mentee_id uuid NOT NULL REFERENCES public.profiles(id),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id),
  service_id uuid NOT NULL REFERENCES public.services(id),
  credits_total int NOT NULL,
  credits_remaining int NOT NULL,
  expires_at timestamptz,
  is_expired boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.package_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mentees can view own credits" ON public.package_credits
  FOR SELECT USING (auth.uid() = mentee_id);
CREATE POLICY "Mentors can view credits for their packages" ON public.package_credits
  FOR SELECT USING (auth.uid() = mentor_id);

-- Discount codes
CREATE TABLE public.discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id) ON DELETE CASCADE,
  code text NOT NULL,
  discount_type text NOT NULL,
  discount_value numeric(8,2) NOT NULL,
  service_id uuid REFERENCES public.services(id),
  max_uses int,
  uses_count int DEFAULT 0,
  per_mentee_limit int,
  expires_at timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE (mentor_id, code)
);

ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view active codes" ON public.discount_codes
  FOR SELECT USING (is_active = true);
CREATE POLICY "Mentors can view own codes" ON public.discount_codes
  FOR SELECT USING (auth.uid() = mentor_id);
CREATE POLICY "Mentors can insert own codes" ON public.discount_codes
  FOR INSERT WITH CHECK (auth.uid() = mentor_id);
CREATE POLICY "Mentors can update own codes" ON public.discount_codes
  FOR UPDATE USING (auth.uid() = mentor_id);
CREATE POLICY "Mentors can delete own codes" ON public.discount_codes
  FOR DELETE USING (auth.uid() = mentor_id);

-- Discount code usage
CREATE TABLE public.discount_code_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id uuid NOT NULL REFERENCES public.discount_codes(id),
  mentee_id uuid NOT NULL REFERENCES public.profiles(id),
  booking_id uuid REFERENCES public.bookings(id),
  discount_usd numeric(8,2),
  used_at timestamptz DEFAULT now()
);

ALTER TABLE public.discount_code_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mentees can insert own usage" ON public.discount_code_usage
  FOR INSERT WITH CHECK (auth.uid() = mentee_id);
CREATE POLICY "Mentees can view own usage" ON public.discount_code_usage
  FOR SELECT USING (auth.uid() = mentee_id);
CREATE POLICY "Mentors can view usage of own codes" ON public.discount_code_usage
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.discount_codes dc WHERE dc.id = discount_code_usage.code_id AND dc.mentor_id = auth.uid()
  ));
CREATE POLICY "Admins can view all usage" ON public.discount_code_usage
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Profile views
CREATE TABLE public.profile_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.mentor_profiles(user_id),
  viewer_id uuid REFERENCES public.profiles(id),
  viewed_at timestamptz DEFAULT now()
);

ALTER TABLE public.profile_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert views" ON public.profile_views
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Mentors can view own profile views" ON public.profile_views
  FOR SELECT USING (auth.uid() = mentor_id);
CREATE POLICY "Admins can view all profile views" ON public.profile_views
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Extend bookings
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS discount_code_id uuid REFERENCES public.discount_codes(id),
  ADD COLUMN IF NOT EXISTS discount_amount_usd numeric(8,2),
  ADD COLUMN IF NOT EXISTS package_credit_id uuid REFERENCES public.package_credits(id);

-- Extend transactions
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS discount_code_id uuid REFERENCES public.discount_codes(id);

-- Feature flags
INSERT INTO public.platform_settings (key, value, description)
VALUES 
  ('feature_mentor_analytics', 'false'::jsonb, 'Enable mentor analytics dashboard'),
  ('feature_packages', 'false'::jsonb, 'Enable service packages')
ON CONFLICT (key) DO NOTHING;
