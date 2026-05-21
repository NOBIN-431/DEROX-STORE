import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const RUPANTORPAY_CHECKOUT_URL = "https://payment.rupantorpay.com/api/payment/checkout";
const RUPANTORPAY_VERIFY_URL = "https://payment.rupantorpay.com/api/payment/verify-payment";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const rupantorApiKey = Deno.env.get("RUPANTORPAY_API_KEY");

    if (!rupantorApiKey) {
      return new Response(
        JSON.stringify({ error: "RUPANTORPAY_API_KEY is not configured" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await userSupabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;
    const userEmail = (claimsData.claims as any).email || "";

    const adminSupabase = createClient(supabaseUrl, serviceRoleKey);
    const { action, ...body } = await req.json();

    // ---- CREATE CHECKOUT ----
    if (action === "create-checkout") {
      const { order_id, redirect_url } = body;
      if (!order_id || !redirect_url) {
        return new Response(JSON.stringify({ error: "Missing required fields" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Verify order belongs to user and get amount from DB (server-side, tamper-proof)
      const { data: order, error: orderErr } = await adminSupabase
        .from("orders")
        .select("id, user_id, total_amount")
        .eq("id", order_id)
        .single();

      if (orderErr || !order || order.user_id !== userId) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get user profile
      const { data: profile } = await adminSupabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", userId)
        .single();

      const amount = order.total_amount;

      // Create RupantorPay checkout
      const checkoutRes = await fetch(RUPANTORPAY_CHECKOUT_URL, {
        method: "POST",
        headers: {
          "X-API-KEY": rupantorApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullname: profile?.full_name || "Customer",
          email: userEmail,
          amount: amount.toString(),
          success_url: redirect_url,
          cancel_url: redirect_url + "?status=cancelled",
          webhook_url: `${supabaseUrl}/functions/v1/rupantorpay-webhook`,
          meta_data: JSON.stringify({
            order_id,
            user_id: userId,
          }),
        }),
      });

      const checkoutData = await checkoutRes.json();
      console.log("RupantorPay checkout response:", JSON.stringify(checkoutData));

      if (!checkoutRes.ok || !checkoutData.status || !checkoutData.payment_url) {
        console.error("RupantorPay checkout error:", checkoutData);
        throw new Error(`RupantorPay error: ${checkoutData.message || JSON.stringify(checkoutData)}`);
      }

      return new Response(
        JSON.stringify({ payment_url: checkoutData.payment_url }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---- VERIFY PAYMENT ----
    if (action === "verify-payment") {
      const { transaction_id, order_id } = body;
      if (!transaction_id) {
        return new Response(JSON.stringify({ error: "transaction_id required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const verifyRes = await fetch(RUPANTORPAY_VERIFY_URL, {
        method: "POST",
        headers: {
          "X-API-KEY": rupantorApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ transaction_id }),
      });

      const verifyData = await verifyRes.json();
      console.log("RupantorPay verify response:", JSON.stringify(verifyData));

      if (!verifyRes.ok) {
        throw new Error(`Verify error: ${JSON.stringify(verifyData)}`);
      }

      const status = verifyData.status;
      // Try to get order_id from metadata or from the request body
      const resolvedOrderId = order_id || (typeof verifyData.metadata === "object" ? verifyData.metadata?.order_id : null);

      if (status === "COMPLETED" && resolvedOrderId) {
        // Verify order belongs to user
        const { data: order } = await adminSupabase
          .from("orders")
          .select("id, user_id, payment_status")
          .eq("id", resolvedOrderId)
          .single();

        if (!order || order.user_id !== userId) {
          return new Response(JSON.stringify({ error: "Order not found" }), {
            status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Prevent double-processing
        if (order.payment_status === "paid") {
          return new Response(
            JSON.stringify({ success: true, status: "COMPLETED", already_processed: true }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Update order with payment details
        await adminSupabase
          .from("orders")
          .update({
            payment_status: "paid",
            payment_method: verifyData.payment_method || "rupantorpay",
            payment_number: `TXN: ${transaction_id} | TRX: ${verifyData.trx_id || "N/A"} | Method: ${verifyData.payment_method || "N/A"}`,
          })
          .eq("id", resolvedOrderId);

        // Auto-assign keys
        const { data: orderItems } = await adminSupabase
          .from("order_items")
          .select("id, product_id, quantity, pricing_plan")
          .eq("order_id", resolvedOrderId)
          .is("assigned_key_id", null);

        const assignedKeys: { item_id: string; key: string }[] = [];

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
            await adminSupabase
              .from("product_keys")
              .update({ status: "sold" })
              .eq("id", availableKey.id);

            await adminSupabase
              .from("order_items")
              .update({ assigned_key_id: availableKey.id, assigned_key: availableKey.license_key })
              .eq("id", item.id);

            assignedKeys.push({ item_id: item.id, key: availableKey.license_key });
          }
        }

        // Check if all items delivered
        const { data: remaining } = await adminSupabase
          .from("order_items")
          .select("id")
          .eq("order_id", resolvedOrderId)
          .is("assigned_key_id", null);

        if (!remaining || remaining.length === 0) {
          await adminSupabase
            .from("orders")
            .update({ delivery_status: "delivered" })
            .eq("id", resolvedOrderId);
        }

        return new Response(
          JSON.stringify({
            success: true,
            status: "COMPLETED",
            assigned_keys: assignedKeys,
            order_id: resolvedOrderId,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: false, status, data: verifyData }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("RupantorPay error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
