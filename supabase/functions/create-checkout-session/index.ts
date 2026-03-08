import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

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
      .select('stripe_account_id, stripe_onboarding_complete')
      .eq('user_id', mentor_id)
      .single()

    // STUBBED: In production, this would create a real Stripe Checkout Session
    // For now, we simulate a successful checkout session
    
    const priceUsd = service.price_usd || 0
    const platformFeeUsd = Math.round(priceUsd * 0.10 * 100) / 100
    const mentorPayoutUsd = priceUsd - platformFeeUsd

    // Create transaction record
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

    // Update booking to confirmed with payment held
    await supabase
      .from('bookings')
      .update({
        status: 'confirmed',
        payment_status: 'held',
      })
      .eq('id', booking_id)

    // STUBBED: Return a fake checkout URL that redirects to success
    // In production, this would be a real Stripe Checkout URL
    const checkoutUrl = `${return_url}?session_id=${transaction.stripe_checkout_session_id}&booking_id=${booking_id}`

    return new Response(
      JSON.stringify({ 
        checkout_url: checkoutUrl,
        session_id: transaction.stripe_checkout_session_id,
        // For testing, we auto-confirm since Stripe is stubbed
        auto_confirmed: true 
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
