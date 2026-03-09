import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin with service role
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: adminRole } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (!adminRole) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action, params } = body;

    // Route admin actions
    switch (action) {
      case "get_stats": {
        const [users, mentors, bookings, transactions, reports] = await Promise.all([
          adminClient.from("profiles").select("id, role, created_at, status", { count: "exact" }),
          adminClient.from("mentor_profiles").select("user_id, verified, total_sessions, average_rating", { count: "exact" }),
          adminClient.from("bookings").select("id, status, created_at, payment_status, scheduled_at", { count: "exact" }),
          adminClient.from("transactions").select("id, amount_usd, platform_fee_usd, status, created_at"),
          adminClient.from("moderation_reports").select("id, status", { count: "exact" }).eq("status", "pending"),
        ]);

        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const weekBookings = (bookings.data || []).filter(b => new Date(b.created_at) >= weekAgo);
        const weekRevenue = (transactions.data || [])
          .filter(t => t.status === "completed" && new Date(t.created_at) >= weekAgo)
          .reduce((s, t) => s + (Number(t.amount_usd) || 0), 0);
        const monthFees = (transactions.data || [])
          .filter(t => t.status === "completed" && new Date(t.created_at) >= monthAgo)
          .reduce((s, t) => s + (Number(t.platform_fee_usd) || 0), 0);
        const activeMentors = (mentors.data || []).filter(m => (m.total_sessions || 0) > 0).length;

        return new Response(JSON.stringify({
          total_users: users.count || 0,
          active_mentors: activeMentors,
          sessions_this_week: weekBookings.length,
          revenue_this_week: weekRevenue,
          platform_fees_month: monthFees,
          open_reports: reports.count || 0,
          pending_verifications: (mentors.data || []).filter(m => !m.verified).length,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      case "get_users": {
        let query = adminClient.from("profiles").select("*")
        if (params?.role && params.role !== "all") query = query.eq("role", params.role)
        if (params?.status && params.status !== "all") query = query.eq("status", params.status)
        if (params?.search) query = query.or(`full_name.ilike.%${params.search}%,id.eq.${params.search}`)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 19)
        const { data, count } = await query
        return new Response(JSON.stringify({ users: data || [], count }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_mentors": {
        const { data } = await adminClient.from("mentor_profiles")
          .select("*, profiles:user_id(full_name, status)")
          .order("created_at", { ascending: false })
        return new Response(JSON.stringify({ mentors: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "verify_mentor": {
        await adminClient.from("mentor_profiles").update({ verified: params.verified }).eq("user_id", params.mentor_id);
        await adminClient.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: params.verified ? "mentor_verified" : "mentor_unverified",
          target_type: "user",
          target_id: params.mentor_id,
          target_name: params.mentor_name || "",
        });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "update_user_status": {
        const updateData: Record<string, unknown> = { status: params.status };
        if (params.status === "suspended") {
          updateData.suspended_until = params.suspended_until || null;
          updateData.suspension_reason = params.reason || null;
        }
        if (params.status === "active") {
          updateData.suspended_until = null;
          updateData.suspension_reason = null;
        }
        await adminClient.from("profiles").update(updateData).eq("id", params.user_id);
        await adminClient.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: `user_${params.status}`,
          target_type: "user",
          target_id: params.user_id,
          target_name: params.user_name || "",
          details: params.reason || null,
        });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_sessions": {
        let query = adminClient.from("bookings").select("*, services:service_id(title, type), mentee:mentee_id(full_name), mentor_profile:mentor_id(username, user_id)")
        if (params?.status && params.status !== "all") query = query.eq("status", params.status)
        if (params?.search) query = query.or(`id.eq.${params.search}`)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 24)
        const { data } = await query
        return new Response(JSON.stringify({ sessions: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_transactions": {
        let query = adminClient.from("transactions").select("*, bookings:booking_id(mentee_id, mentor_id, service_id)")
        if (params?.status && params.status !== "all") query = query.eq("status", params.status)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 24)
        const { data } = await query
        return new Response(JSON.stringify({ transactions: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_refund_requests": {
        const { data } = await adminClient.from("refund_requests")
          .select("*, profiles:mentee_id(full_name), bookings:booking_id(mentor_id, service_id)")
          .order("created_at", { ascending: false })
        return new Response(JSON.stringify({ refunds: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "update_refund": {
        await adminClient.from("refund_requests").update({
          status: params.status,
          admin_id: user.id,
          admin_notes: params.notes || null,
          resolved_at: new Date().toISOString(),
        }).eq("id", params.refund_id);
        await adminClient.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: `refund_${params.status}`,
          target_type: "transaction",
          target_id: params.refund_id,
          details: params.notes || null,
        });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_reports": {
        const { data } = await adminClient.from("moderation_reports")
          .select("*, reporter:reporter_id(full_name), reported:reported_user_id(full_name)")
          .order("created_at", { ascending: false })
        return new Response(JSON.stringify({ reports: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "resolve_report": {
        await adminClient.from("moderation_reports").update({
          status: "resolved",
          resolution: params.resolution,
          resolution_notes: params.notes || null,
          resolved_at: new Date().toISOString(),
          assigned_to: user.id,
        }).eq("id", params.report_id);
        await adminClient.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: `report_${params.resolution}`,
          target_type: "user",
          target_id: params.report_id,
          details: params.notes || null,
        });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_settings": {
        const { data } = await adminClient.from("platform_settings").select("*").order("key");
        return new Response(JSON.stringify({ settings: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "update_setting": {
        const { data: existing } = await adminClient.from("platform_settings").select("value").eq("key", params.key).single();
        await adminClient.from("platform_settings").update({
          value: params.value,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        }).eq("key", params.key);
        await adminClient.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: "setting_updated",
          target_type: "setting",
          target_id: params.key,
          old_value: existing?.value,
          new_value: params.value,
        });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_audit_logs": {
        let query = adminClient.from("admin_audit_logs").select("*")
        if (params?.action_type) query = query.eq("action_type", params.action_type)
        if (params?.search) query = query.or(`target_name.ilike.%${params.search}%,details.ilike.%${params.search}%`)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 49)
        const { data } = await query
        return new Response(JSON.stringify({ logs: data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_chart_data": {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const [signups, sessions] = await Promise.all([
          adminClient.from("profiles").select("role, created_at").gte("created_at", thirtyDaysAgo),
          adminClient.from("bookings").select("status, created_at").gte("created_at", thirtyDaysAgo),
        ]);
        return new Response(JSON.stringify({ signups: signups.data || [], sessions: sessions.data || [] }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Unknown action" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
