import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// This function would be called by a cron job every hour
// It releases payments 24h after session completion

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Find bookings where:
    // - status = completed
    // - payment_status = held
    // - completed_at < NOW() - 24 hours
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    const { data: eligibleBookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('id, mentor_id')
      .eq('status', 'completed')
      .eq('payment_status', 'held')
      .lt('completed_at', twentyFourHoursAgo)

    if (bookingsError) {
      throw new Error(`Failed to fetch bookings: ${bookingsError.message}`)
    }

    const results = []

    for (const booking of eligibleBookings || []) {
      // STUBBED: In production, this would trigger a Stripe transfer
      // For now, we just update the status

      // Update transaction
      const { error: txError } = await supabase
        .from('transactions')
        .update({
          status: 'released',
          payout_status: 'processing',
          stripe_transfer_id: `stub_tr_${crypto.randomUUID()}`,
          mentor_payout_released_at: new Date().toISOString(),
        })
        .eq('booking_id', booking.id)

      // Update booking
      await supabase
        .from('bookings')
        .update({ payment_status: 'released' })
        .eq('id', booking.id)

      results.push({ booking_id: booking.id, status: 'released' })
    }

    return new Response(
      JSON.stringify({ 
        processed: results.length,
        results 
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
