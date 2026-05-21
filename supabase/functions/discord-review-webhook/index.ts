import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const DISCORD_WEBHOOK_URL = Deno.env.get("DISCORD_REVIEW_WEBHOOK_URL");
    if (!DISCORD_WEBHOOK_URL) {
      console.warn("DISCORD_REVIEW_WEBHOOK_URL not configured, skipping webhook");
      return new Response(JSON.stringify({ success: false, reason: "webhook_not_configured" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { user_name, rating, message } = await req.json();

    const stars = "⭐".repeat(rating) + "☆".repeat(5 - rating);
    const now = new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" });

    const embed = {
      title: "📝 New Customer Review",
      color: 0xf472b6, // pink matching the brand
      fields: [
        { name: "👤 Customer", value: user_name, inline: true },
        { name: "⭐ Rating", value: `${stars} (${rating}/5)`, inline: true },
        { name: "💬 Feedback", value: message },
        { name: "📅 Date", value: now, inline: true },
      ],
      footer: { text: "DEROX STORE • Review System" },
      timestamp: new Date().toISOString(),
    };

    const response = await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ embeds: [embed] }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Discord webhook failed [${response.status}]: ${body}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Discord webhook error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 200, // Don't fail the review submission
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
