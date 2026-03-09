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
    const { code, mentor_id, service_id, mentee_id } = await req.json()

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Find the discount code
    const { data: dc, error } = await supabase
      .from('discount_codes')
      .select('*')
      .eq('mentor_id', mentor_id)
      .eq('code', code.toUpperCase().trim())
      .single()

    if (error || !dc) {
      return new Response(
        JSON.stringify({ valid: false, error: 'Code not found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!dc.is_active) {
      return new Response(
        JSON.stringify({ valid: false, error: 'Code is no longer active' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (dc.expires_at && new Date(dc.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ valid: false, error: 'Code has expired' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (dc.max_uses && dc.uses_count >= dc.max_uses) {
      return new Response(
        JSON.stringify({ valid: false, error: 'Code limit reached' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check service applicability
    if (dc.service_id && dc.service_id !== service_id) {
      return new Response(
        JSON.stringify({ valid: false, error: "Code doesn't apply to this service" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check per-mentee limit
    if (dc.per_mentee_limit && mentee_id) {
      const { count } = await supabase
        .from('discount_code_usage')
        .select('id', { count: 'exact', head: true })
        .eq('code_id', dc.id)
        .eq('mentee_id', mentee_id)

      if ((count || 0) >= dc.per_mentee_limit) {
        return new Response(
          JSON.stringify({ valid: false, error: "You've already used this code" }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Calculate discount
    let discountUsd = 0
    // We need the service price to calculate
    const { data: svc } = await supabase
      .from('services')
      .select('price_usd')
      .eq('id', service_id)
      .single()

    const servicePrice = svc?.price_usd ? Number(svc.price_usd) : 0

    if (dc.discount_type === 'percentage') {
      discountUsd = Math.round(servicePrice * (Number(dc.discount_value) / 100) * 100) / 100
    } else {
      discountUsd = Math.min(Number(dc.discount_value), servicePrice)
    }

    return new Response(
      JSON.stringify({
        valid: true,
        discount_code_id: dc.id,
        discount_type: dc.discount_type,
        discount_value: Number(dc.discount_value),
        discount_usd: discountUsd,
        final_price: Math.max(0, servicePrice - discountUsd),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ valid: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
