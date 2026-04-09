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
    const json = (data: unknown) => new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

    switch (action) {
      case "get_stats": {
        const [users, mentors, bookings, transactions, reports, refunds] = await Promise.all([
          adminClient.from("profiles").select("id, role, created_at, status", { count: "exact" }),
          adminClient.from("mentor_profiles").select("user_id, verified, total_sessions, average_rating", { count: "exact" }),
          adminClient.from("bookings").select("id, status, created_at, payment_status, scheduled_at", { count: "exact" }),
          adminClient.from("transactions").select("id, amount_usd, platform_fee_usd, status, created_at"),
          adminClient.from("moderation_reports").select("id, status", { count: "exact" }).eq("status", "pending"),
          adminClient.from("refund_requests").select("id", { count: "exact" }).eq("status", "pending"),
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

        // Flagged reviews count
        const { count: flaggedReviews } = await adminClient.from("reviews").select("id", { count: "exact", head: true }).eq("is_flagged", true);

        return json({
          total_users: users.count || 0,
          active_mentors: activeMentors,
          total_mentors: mentors.count || 0,
          sessions_this_week: weekBookings.length,
          total_sessions: bookings.count || 0,
          revenue_this_week: weekRevenue,
          platform_fees_month: monthFees,
          open_reports: reports.count || 0,
          pending_verifications: (mentors.data || []).filter(m => !m.verified).length,
          pending_refunds: refunds.count || 0,
          flagged_reviews: flaggedReviews || 0,
        });
      }

      case "get_users": {
        let query = adminClient.from("profiles").select("*")
        if (params?.role && params.role !== "all") query = query.eq("role", params.role)
        if (params?.status && params.status !== "all") query = query.eq("status", params.status)
        if (params?.search) query = query.or(`full_name.ilike.%${params.search}%,id.eq.${params.search}`)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 19)
        const { data, count } = await query
        return json({ users: data || [], count });
      }

      case "get_user_detail": {
        // Get profile, bookings, reviews, goals, messages count
        const userId = params.user_id;
        const [profile, bookings, reviewsGiven, reviewsReceived, goals, conversations] = await Promise.all([
          adminClient.from("profiles").select("*").eq("id", userId).single(),
          adminClient.from("bookings").select("id, status, scheduled_at, created_at, service_id, mentor_id, mentee_id, payment_status, video_room_url, cancellation_reason, cancelled_at")
            .or(`mentee_id.eq.${userId},mentor_id.eq.${userId}`)
            .order("created_at", { ascending: false }).limit(20),
          adminClient.from("reviews").select("id, rating, review_text, created_at, mentor_id, booking_id, is_flagged").eq("mentee_id", userId).order("created_at", { ascending: false }).limit(10),
          adminClient.from("reviews").select("id, rating, review_text, created_at, mentee_id, booking_id, is_flagged").eq("mentor_id", userId).order("created_at", { ascending: false }).limit(10),
          adminClient.from("goals").select("id, title, status, created_at").eq("mentee_id", userId).order("created_at", { ascending: false }).limit(10),
          adminClient.from("conversations").select("id, booking_id, created_at, mentee_id, mentor_id")
            .or(`mentee_id.eq.${userId},mentor_id.eq.${userId}`)
            .order("created_at", { ascending: false }).limit(10),
        ]);
        // Mentor profile if exists
        const { data: mentorProfile } = await adminClient.from("mentor_profiles").select("*").eq("user_id", userId).maybeSingle();
        // Transactions
        const bookingIds = (bookings.data || []).map(b => b.id);
        let transactions: any[] = [];
        if (bookingIds.length > 0) {
          const { data: txs } = await adminClient.from("transactions").select("*").in("booking_id", bookingIds);
          transactions = txs || [];
        }

        return json({
          profile: profile.data,
          mentor_profile: mentorProfile,
          bookings: bookings.data || [],
          reviews_given: reviewsGiven.data || [],
          reviews_received: reviewsReceived.data || [],
          goals: goals.data || [],
          conversations: conversations.data || [],
          transactions,
        });
      }

      case "get_mentors": {
        const { data } = await adminClient.from("mentor_profiles")
          .select("*, profiles:user_id(full_name, status, email:id)")
          .order("created_at", { ascending: false })
        return json({ mentors: data || [] });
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
        return json({ success: true });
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
        return json({ success: true });
      }

      case "get_sessions": {
        let query = adminClient.from("bookings")
          .select("*, services:service_id(title, type, price_usd, is_free), mentee:mentee_id(full_name), mentor_profile:mentor_id(username, user_id)")
        if (params?.status && params.status !== "all") query = query.eq("status", params.status)
        if (params?.search) {
          query = query.or(`id.eq.${params.search}`)
        }
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 24)
        const { data } = await query
        return json({ sessions: data || [] });
      }

      case "get_booking_detail": {
        const bookingId = params.booking_id;
        const [booking, notes, transaction, review, conversation] = await Promise.all([
          adminClient.from("bookings")
            .select("*, services:service_id(title, type, price_usd, is_free, duration_minutes, delivery_format), mentee:mentee_id(full_name, avatar_url), mentor_profile:mentor_id(username, user_id)")
            .eq("id", bookingId).single(),
          adminClient.from("session_notes").select("*").eq("booking_id", bookingId).maybeSingle(),
          adminClient.from("transactions").select("*").eq("booking_id", bookingId).maybeSingle(),
          adminClient.from("reviews").select("*").eq("booking_id", bookingId).maybeSingle(),
          adminClient.from("conversations").select("id, created_at").eq("booking_id", bookingId).maybeSingle(),
        ]);
        // Get mentor name
        let mentorName = booking.data?.mentor_profile?.username || "Unknown";
        if (booking.data?.mentor_profile?.user_id) {
          const { data: mp } = await adminClient.from("profiles").select("full_name").eq("id", booking.data.mentor_profile.user_id).single();
          if (mp?.full_name) mentorName = mp.full_name;
        }

        return json({
          booking: booking.data,
          mentor_name: mentorName,
          notes: notes.data,
          transaction: transaction.data,
          review: review.data,
          conversation_id: conversation.data?.id || null,
        });
      }

      case "get_transactions": {
        let query = adminClient.from("transactions")
          .select("*, bookings:booking_id(mentee_id, mentor_id, service_id, status)")
        if (params?.status && params.status !== "all") query = query.eq("status", params.status)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 24)
        const { data } = await query

        // Enrich with names
        const enriched = [];
        for (const tx of (data || [])) {
          let menteeName = null, mentorName = null;
          if (tx.bookings?.mentee_id) {
            const { data: p } = await adminClient.from("profiles").select("full_name").eq("id", tx.bookings.mentee_id).single();
            menteeName = p?.full_name;
          }
          if (tx.bookings?.mentor_id) {
            const { data: p } = await adminClient.from("profiles").select("full_name").eq("id", tx.bookings.mentor_id).single();
            mentorName = p?.full_name;
          }
          enriched.push({ ...tx, mentee_name: menteeName, mentor_name: mentorName });
        }
        return json({ transactions: enriched });
      }

      case "get_refund_requests": {
        const { data } = await adminClient.from("refund_requests")
          .select("*, profiles:mentee_id(full_name), bookings:booking_id(mentor_id, service_id, scheduled_at, status)")
          .order("created_at", { ascending: false })
        return json({ refunds: data || [] });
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
        return json({ success: true });
      }

      case "get_reports": {
        const { data } = await adminClient.from("moderation_reports")
          .select("*, reporter:reporter_id(full_name), reported:reported_user_id(full_name)")
          .order("created_at", { ascending: false })
        return json({ reports: data || [] });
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
        return json({ success: true });
      }

      case "get_reviews": {
        let query = adminClient.from("reviews")
          .select("*, mentee:mentee_id(full_name), mentor_profile:mentor_id(username)")
        if (params?.flagged_only) query = query.eq("is_flagged", true)
        if (params?.hidden_only) query = query.eq("is_visible", false)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 24)
        const { data } = await query

        // Get mentor names
        const enriched = [];
        for (const r of (data || [])) {
          let mentorName = r.mentor_profile?.username || "Unknown";
          const { data: p } = await adminClient.from("profiles").select("full_name").eq("id", r.mentor_id).single();
          if (p?.full_name) mentorName = p.full_name;
          enriched.push({ ...r, mentor_name: mentorName, mentee_name: r.mentee?.full_name || "Unknown" });
        }
        return json({ reviews: enriched });
      }

      case "update_review_visibility": {
        await adminClient.from("reviews").update({
          is_visible: params.is_visible,
          is_flagged: params.is_flagged !== undefined ? params.is_flagged : undefined,
        }).eq("id", params.review_id);
        await adminClient.from("admin_audit_logs").insert({
          admin_id: user.id,
          action_type: params.is_visible ? "review_restored" : "review_hidden",
          target_type: "review",
          target_id: params.review_id,
          details: params.reason || null,
        });
        return json({ success: true });
      }

      case "get_services_overview": {
        const { data } = await adminClient.from("services")
          .select("*, mentor_profile:mentor_id(username, user_id)")
          .order("created_at", { ascending: false })
          .range(params?.offset || 0, (params?.offset || 0) + 49)

        const enriched = [];
        for (const s of (data || [])) {
          let mentorName = s.mentor_profile?.username || "Unknown";
          if (s.mentor_profile?.user_id) {
            const { data: p } = await adminClient.from("profiles").select("full_name").eq("id", s.mentor_profile.user_id).single();
            if (p?.full_name) mentorName = p.full_name;
          }
          enriched.push({ ...s, mentor_name: mentorName });
        }
        return json({ services: enriched });
      }

      case "get_conversations_debug": {
        const { data } = await adminClient.from("conversations")
          .select("*, mentee:mentee_id(full_name), mentor:mentor_id(full_name)")
          .order("created_at", { ascending: false })
          .range(params?.offset || 0, (params?.offset || 0) + 24)

        // Get message counts
        const enriched = [];
        for (const c of (data || [])) {
          const { count } = await adminClient.from("messages").select("id", { count: "exact", head: true }).eq("conversation_id", c.id);
          enriched.push({ ...c, message_count: count || 0 });
        }
        return json({ conversations: enriched });
      }

      case "get_availability_debug": {
        const { data } = await adminClient.from("availability_slots")
          .select("*")
          .eq("mentor_id", params.mentor_id)
          .order("day_of_week", { ascending: true })
        return json({ slots: data || [] });
      }

      case "get_discount_codes_overview": {
        const { data } = await adminClient.from("discount_codes")
          .select("*, usage:discount_code_usage(count)")
          .order("created_at", { ascending: false })
          .range(params?.offset || 0, (params?.offset || 0) + 49)

        const enriched = [];
        for (const dc of (data || [])) {
          let mentorName = "Unknown";
          const { data: mp } = await adminClient.from("mentor_profiles").select("username, user_id").eq("user_id", dc.mentor_id).single();
          if (mp?.user_id) {
            const { data: p } = await adminClient.from("profiles").select("full_name").eq("id", mp.user_id).single();
            if (p?.full_name) mentorName = p.full_name;
          }
          enriched.push({ ...dc, mentor_name: mentorName });
        }
        return json({ codes: enriched });
      }

      case "get_settings": {
        const { data } = await adminClient.from("platform_settings").select("*").order("key");
        return json({ settings: data || [] });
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
        return json({ success: true });
      }

      case "get_audit_logs": {
        let query = adminClient.from("admin_audit_logs").select("*")
        if (params?.action_type) query = query.eq("action_type", params.action_type)
        if (params?.search) query = query.or(`target_name.ilike.%${params.search}%,details.ilike.%${params.search}%`)
        query = query.order("created_at", { ascending: false }).range(params?.offset || 0, (params?.offset || 0) + 49)
        const { data } = await query
        return json({ logs: data || [] });
      }

      case "get_chart_data": {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const [signups, sessions, revenue] = await Promise.all([
          adminClient.from("profiles").select("role, created_at").gte("created_at", thirtyDaysAgo),
          adminClient.from("bookings").select("status, created_at").gte("created_at", thirtyDaysAgo),
          adminClient.from("transactions").select("amount_usd, platform_fee_usd, created_at, status").gte("created_at", thirtyDaysAgo),
        ]);
        return json({ signups: signups.data || [], sessions: sessions.data || [], revenue: revenue.data || [] });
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
