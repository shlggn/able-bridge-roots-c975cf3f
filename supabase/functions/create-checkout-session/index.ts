import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import Stripe from "https://esm.sh/stripe@18.5.0"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { booking_id, service_id, mentor_id, return_url } = await req.json()

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', booking_id)
      .single()

    if (bookingError || !booking) {
      return new Response(
        JSON.stringify({ error: 'Booking not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch service
    const { data: service, error: serviceError } = await supabase
      .from('services')
      .select('*')
      .eq('id', service_id)
      .single()

    if (serviceError || !service) {
      return new Response(
        JSON.stringify({ error: 'Service not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch mentor Stripe account
    const { data: mentorProfile } = await supabase
      .from('mentor_profiles')
      .select('stripe_account_id, stripe_onboarding_complete, username')
      .eq('user_id', mentor_id)
      .single()

    // Fetch mentor name
    const { data: mentorProf } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', mentor_id)
      .single()

    // Fetch mentee email
    const { data: menteeProfile } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', booking.mentee_id)
      .single()

    const priceUsd = service.price_usd || 0
    const priceCents = Math.round(priceUsd * 100)
    const platformFeeCents = Math.round(priceCents * 0.10) // 10% platform fee

    // If Stripe is configured and mentor has Connect account, create real checkout
    if (stripeKey && mentorProfile?.stripe_account_id && mentorProfile?.stripe_onboarding_complete) {
      const stripe = new Stripe(stripeKey, { apiVersion: '2025-08-27.basil' })

      const mentorName = mentorProf?.full_name || mentorProfile.username || 'Mentor'

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: [{
          price_data: {
            currency: 'usd',
            unit_amount: priceCents,
            product_data: {
              name: service.title,
              description: `Session with ${mentorName} on AbleBridge`,
            },
          },
          quantity: 1,
        }],
        payment_intent_data: {
          application_fee_amount: platformFeeCents,
          transfer_data: {
            destination: mentorProfile.stripe_account_id,
          },
        },
        success_url: `${return_url}?session_id={CHECKOUT_SESSION_ID}&booking_id=${booking_id}`,
        cancel_url: `${return_url.replace('/booking/success', '/booking/cancelled')}?booking_id=${booking_id}`,
        metadata: {
          booking_id,
          service_id,
          mentor_id,
          mentee_id: booking.mentee_id,
        },
      })

      // Create transaction record
      await supabase.from('transactions').insert({
        booking_id,
        stripe_checkout_session_id: session.id,
        amount_usd: priceUsd,
        platform_fee_usd: Math.round(priceUsd * 0.10 * 100) / 100,
        mentor_payout_usd: priceUsd - Math.round(priceUsd * 0.10 * 100) / 100,
        status: 'pending',
        payout_status: 'pending',
      })

      return new Response(
        JSON.stringify({ checkout_url: session.url, session_id: session.id }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fallback: Stub mode (mentor hasn't connected Stripe or Stripe key missing)
    const platformFeeUsd = Math.round(priceUsd * 0.10 * 100) / 100
    const mentorPayoutUsd = priceUsd - platformFeeUsd

    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        booking_id,
        stripe_checkout_session_id: `stub_cs_${crypto.randomUUID()}`,
        stripe_payment_intent_id: `stub_pi_${crypto.randomUUID()}`,
        amount_usd: priceUsd,
        platform_fee_usd: platformFeeUsd,
        mentor_payout_usd: mentorPayoutUsd,
        status: 'held',
        payout_status: 'pending',
      })
      .select()
      .single()

    if (txError) {
      return new Response(
        JSON.stringify({ error: 'Failed to create transaction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Update booking to confirmed
    await supabase
      .from('bookings')
      .update({ status: 'confirmed', payment_status: 'held' })
      .eq('id', booking_id)

    const checkoutUrl = `${return_url}?session_id=${transaction.stripe_checkout_session_id}&booking_id=${booking_id}`

    return new Response(
      JSON.stringify({
        checkout_url: checkoutUrl,
        session_id: transaction.stripe_checkout_session_id,
        auto_confirmed: true,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
