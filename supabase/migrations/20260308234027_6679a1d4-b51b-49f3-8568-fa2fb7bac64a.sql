-- Add Stripe columns to mentor_profiles
ALTER TABLE public.mentor_profiles
ADD COLUMN IF NOT EXISTS stripe_account_id text,
ADD COLUMN IF NOT EXISTS stripe_onboarding_complete boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS payout_schedule text DEFAULT 'weekly';

-- Create transactions table
CREATE TABLE public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES public.bookings(id) ON DELETE CASCADE,
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  stripe_transfer_id text,
  amount_usd numeric(8,2),
  platform_fee_usd numeric(8,2),
  mentor_payout_usd numeric(8,2),
  status text DEFAULT 'pending',
  payout_status text DEFAULT 'pending',
  mentor_payout_released_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create refund_requests table
CREATE TABLE public.refund_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES public.bookings(id) ON DELETE CASCADE,
  transaction_id uuid REFERENCES public.transactions(id) ON DELETE SET NULL,
  mentee_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  reason text NOT NULL,
  notes text,
  status text DEFAULT 'pending',
  admin_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  admin_notes text,
  stripe_refund_id text,
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refund_requests ENABLE ROW LEVEL SECURITY;

-- RLS for transactions: SELECT for mentee_id or mentor_id in related booking
CREATE POLICY "Users can view own transactions"
ON public.transactions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = transactions.booking_id
    AND (b.mentee_id = auth.uid() OR b.mentor_id = auth.uid())
  )
);

-- RLS for refund_requests
CREATE POLICY "Mentees can view own refund requests"
ON public.refund_requests FOR SELECT
USING (mentee_id = auth.uid());

CREATE POLICY "Mentees can create refund requests"
ON public.refund_requests FOR INSERT
WITH CHECK (mentee_id = auth.uid());