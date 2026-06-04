## Goal
Strip Stripe end-to-end. Service prices stay on display, but booking completes instantly with no payment step. Mentor Connect onboarding, payouts, refunds-via-Stripe, and Billing all disappear.

## 1. Edge functions (delete)
Delete these functions from the codebase and from Supabase:
- `create-connect-account`
- `check-connect-status`
- `create-checkout-session`
- `process-refund`
- `release-payouts`

## 2. Frontend pages / components

**Delete**
- `src/pages/MentorPayouts.tsx`
- `src/pages/Billing.tsx`
- `src/pages/BookingSuccess.tsx` (replace with a simple `/booking-confirmed` page that just shows a success message)

**Update**
- `src/App.tsx` — remove `/mentor/payouts`, `/billing`, old `/booking-success` routes; add lightweight `/booking-confirmed`.
- `src/components/booking/BookingDrawer.tsx` — remove the `create-checkout-session` invoke + Stripe redirect. On submit, insert a `bookings` row directly with `payment_status = 'free'` (or similar) and `status = 'confirmed'`, then navigate to `/booking-confirmed`. Keep price display, discount codes (still validate), and package-credit selection.
- Mentor sidebar / dashboard — remove "Payouts" nav item and any Connect-onboarding banners/CTAs.
- Mentee sidebar — remove "Billing" link.
- `src/pages/admin/AdminTransactions.tsx` — keep as a read-only ledger of historical rows but remove refund button + Stripe IDs from UI. (Or hide the page entirely — see Open question.)
- `src/pages/admin/AdminSessions.tsx`, `AdminUsers.tsx`, `AdminMentors.tsx`, `AdminAnnouncements.tsx` — strip any Stripe status badges, Connect status columns, refund actions.

## 3. Database migration (full removal)
Single migration that:
- Drops columns: `mentor_profiles.stripe_account_id`, `stripe_onboarding_complete`, `payout_schedule`
- Drops columns: `transactions.stripe_payment_intent_id`, `stripe_checkout_session_id`, `stripe_transfer_id`, `mentor_payout_usd`, `mentor_payout_released_at`, `payout_status`
- Drops columns: `refund_requests.stripe_refund_id`
- Drops table: `transactions` (and `refund_requests`) — they only exist to record Stripe activity. See Open question.
- Leaves `bookings.payment_status` in place but repurposes it (values like `free`, `n/a`).
- Leaves `services.price_usd` / `service_packages.price_usd` untouched so prices keep showing.

## 4. Secrets
Delete `STRIPE_SECRET_KEY` after edge functions are gone.

## 5. Admin API edge function
`supabase/functions/admin-api/index.ts` references Stripe (transactions, refunds). Trim those handlers and any Stripe SDK imports/env reads.

## 6. Memory
Remove the "Stripe Integration" memory entry from `mem://index.md` and delete `mem://features/stripe-integration`. Update core memory to drop "Stripe" from the stack line.

## Open questions
1. **`transactions` + `refund_requests` tables**: drop entirely (cleanest), or keep as historical read-only records? Recommend **drop** since they're 100% Stripe artifacts and you're going free.
2. **Admin Transactions page**: remove the route entirely, or keep an empty placeholder? Recommend **remove**.
3. **Mentor earnings displays** anywhere on mentor dashboard — should those go too? Recommend **yes**, since there's no payment to earn from.

Confirm 1–3 (or just say "go with recommendations") and I'll implement.
