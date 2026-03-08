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
    const { refund_request_id, approve, admin_notes } = await req.json()

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get auth user from header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch refund request
    const { data: refundRequest, error: rrError } = await supabase
      .from('refund_requests')
      .select('*, transaction:transactions(*), booking:bookings(*)')
      .eq('id', refund_request_id)
      .single()

    if (rrError || !refundRequest) {
      return new Response(
        JSON.stringify({ error: 'Refund request not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (approve) {
      // STUBBED: In production, this would call Stripe Refunds API
      const stripeRefundId = `stub_re_${crypto.randomUUID()}`

      // Update refund request
      await supabase
        .from('refund_requests')
        .update({
          status: 'approved',
          admin_notes,
          stripe_refund_id: stripeRefundId,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', refund_request_id)

      // Update transaction
      if (refundRequest.transaction_id) {
        await supabase
          .from('transactions')
          .update({ status: 'refunded' })
          .eq('id', refundRequest.transaction_id)
      }

      // Update booking
      if (refundRequest.booking_id) {
        await supabase
          .from('bookings')
          .update({ payment_status: 'refunded' })
          .eq('id', refundRequest.booking_id)
      }

      return new Response(
        JSON.stringify({ success: true, status: 'approved', stripe_refund_id: stripeRefundId }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } else {
      // Deny refund
      await supabase
        .from('refund_requests')
        .update({
          status: 'denied',
          admin_notes,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', refund_request_id)

      return new Response(
        JSON.stringify({ success: true, status: 'denied' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
