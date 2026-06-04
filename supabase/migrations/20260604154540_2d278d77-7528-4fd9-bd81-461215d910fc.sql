DROP TABLE IF EXISTS public.refund_requests CASCADE;
DROP TABLE IF EXISTS public.transactions CASCADE;
ALTER TABLE public.mentor_profiles
  DROP COLUMN IF EXISTS stripe_account_id,
  DROP COLUMN IF EXISTS stripe_onboarding_complete,
  DROP COLUMN IF EXISTS payout_schedule;