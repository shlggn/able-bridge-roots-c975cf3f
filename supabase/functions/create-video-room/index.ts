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
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { booking_id } = await req.json();

    // Fetch booking
    const { data: booking, error: bErr } = await supabase
      .from("bookings")
      .select("id, mentor_id, mentee_id, scheduled_at, duration_minutes, video_room_url")
      .eq("id", booking_id)
      .single();

    if (bErr || !booking) {
      return new Response(JSON.stringify({ error: "Booking not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Only participants can create room
    if (user.id !== booking.mentor_id && user.id !== booking.mentee_id) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // If room already exists, return it
    if (booking.video_room_url) {
      return new Response(JSON.stringify({ room_url: booking.video_room_url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dailyApiKey = Deno.env.get("DAILY_API_KEY");
    if (!dailyApiKey) {
      return new Response(
        JSON.stringify({ error: "Video service not configured" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const scheduledUnix = booking.scheduled_at
      ? Math.floor(new Date(booking.scheduled_at).getTime() / 1000)
      : Math.floor(Date.now() / 1000);
    const durationSec = (booking.duration_minutes || 60) * 60;

    const roomRes = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${dailyApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: booking_id,
        privacy: "private",
        properties: {
          exp: scheduledUnix + durationSec + 3600,
          enable_chat: false,
          enable_screenshare: true,
          enable_recording: false,
        },
      }),
    });

    const roomData = await roomRes.json();

    if (!roomRes.ok) {
      return new Response(JSON.stringify({ error: "Failed to create room", details: roomData }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Save room URL to booking using service role
    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    await adminClient
      .from("bookings")
      .update({ video_room_url: roomData.url })
      .eq("id", booking_id);

    return new Response(JSON.stringify({ room_url: roomData.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
