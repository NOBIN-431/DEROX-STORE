import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const RUPANTORPAY_VERIFY_URL = "https://payment.rupantorpay.com/api/payment/verify-payment";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const rupantorApiKey = Deno.env.get("RUPANTORPAY_API_KEY");

    if (!rupantorApiKey) {
      return new Response(JSON.stringify({ error: "API key not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const transactionId = body.transaction_id || body.transactionId;

    if (!transactionId) {
      return new Response(JSON.stringify({ error: "No transaction_id provided" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Webhook received, verifying transaction:", transactionId);

    // Verify with RupantorPay
    const verifyRes = await fetch(RUPANTORPAY_VERIFY_URL, {
      method: "POST",
      headers: {
        "X-API-KEY": rupantorApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ transaction_id: transactionId }),
    });

    const verifyData = await verifyRes.json();
    console.log("Webhook verify response:", JSON.stringify(verifyData));

    if (verifyData.status !== "COMPLETED") {
      return new Response(JSON.stringify({ success: false, status: verifyData.status }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract order_id from metadata
    let orderId: string | null = null;
    try {
      const metadata = typeof verifyData.metadata === "string"
        ? JSON.parse(verifyData.metadata)
        : verifyData.metadata;
      orderId = metadata?.order_id;
    } catch {
      console.error("Failed to parse metadata");
    }

    if (!orderId) {
      console.error("No order_id in metadata");
      return new Response(JSON.stringify({ error: "No order_id in metadata" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

    // Check if already processed
    const { data: order } = await adminSupabase
      .from("orders")
      .select("id, payment_status")
      .eq("id", orderId)
      .single();

    if (!order) {
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (order.payment_status === "paid") {
      return new Response(JSON.stringify({ success: true, already_processed: true }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update order
    await adminSupabase
      .from("orders")
      .update({
        payment_status: "paid",
        payment_method: verifyData.payment_method || "rupantorpay",
        payment_number: `TXN: ${transactionId} | TRX: ${verifyData.trx_id || "N/A"} | Method: ${verifyData.payment_method || "N/A"}`,
      })
      .eq("id", orderId);

    // Auto-assign keys
    const { data: orderItems } = await adminSupabase
      .from("order_items")
      .select("id, product_id, quantity, pricing_plan")
      .eq("order_id", orderId)
      .is("assigned_key_id", null);

    for (const item of orderItems || []) {
      const planType = item.pricing_plan || "one_time";
      const { data: availableKey } = await adminSupabase
        .from("product_keys")
        .select("id, license_key")
        .eq("product_id", item.product_id)
        .eq("plan_type", planType)
        .eq("status", "available")
        .limit(1)
        .single();

      if (availableKey) {
        await adminSupabase.from("product_keys").update({ status: "sold" }).eq("id", availableKey.id);
        await adminSupabase.from("order_items").update({
          assigned_key_id: availableKey.id,
          assigned_key: availableKey.license_key,
        }).eq("id", item.id);
      }
    }

    // Check if all delivered
    const { data: remaining } = await adminSupabase
      .from("order_items")
      .select("id")
      .eq("order_id", orderId)
      .is("assigned_key_id", null);

    if (!remaining || remaining.length === 0) {
      await adminSupabase.from("orders").update({ delivery_status: "delivered" }).eq("id", orderId);
    }

    console.log("Webhook processed successfully for order:", orderId);
    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
