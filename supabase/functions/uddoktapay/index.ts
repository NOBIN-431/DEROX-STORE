import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const uddoktaApiKey = Deno.env.get("UDDOKTAPAY_API_KEY");
    const uddoktaBaseUrl = Deno.env.get("UDDOKTAPAY_BASE_URL") || "https://sandbox.uddoktapay.com";

    if (!uddoktaApiKey) {
      return new Response(
        JSON.stringify({ error: "UDDOKTAPAY_API_KEY is not configured" }),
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
      const { order_id, amount, product_name, redirect_url } = body;
      if (!order_id || !amount || !redirect_url) {
        return new Response(JSON.stringify({ error: "Missing required fields" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Verify order belongs to user
      const { data: order, error: orderErr } = await adminSupabase
        .from("orders")
        .select("id, user_id")
        .eq("id", order_id)
        .single();

      if (orderErr || !order || order.user_id !== userId) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get user profile for full name
      const { data: profile } = await adminSupabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", userId)
        .single();

      // Create UddoktaPay checkout
      const checkoutRes = await fetch(`${uddoktaBaseUrl}/api/checkout-v2`, {
        method: "POST",
        headers: {
          "RT-UDDOKTAPAY-API-KEY": uddoktaApiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          full_name: profile?.full_name || "Customer",
          email: userEmail,
          amount: amount.toString(),
          metadata: {
            order_id,
            user_id: userId,
          },
          redirect_url,
          cancel_url: redirect_url + "?status=cancelled",
          webhook_url: `${supabaseUrl}/functions/v1/uddoktapay-webhook`,
        }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok || !checkoutData.payment_url) {
        console.error("UddoktaPay checkout error:", checkoutData);
        throw new Error(`UddoktaPay error: ${JSON.stringify(checkoutData)}`);
      }

      return new Response(
        JSON.stringify({ payment_url: checkoutData.payment_url }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---- VERIFY PAYMENT ----
    if (action === "verify-payment") {
      const { invoice_id } = body;
      if (!invoice_id) {
        return new Response(JSON.stringify({ error: "invoice_id required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const verifyRes = await fetch(`${uddoktaBaseUrl}/api/verify-payment`, {
        method: "POST",
        headers: {
          "RT-UDDOKTAPAY-API-KEY": uddoktaApiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ invoice_id }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        throw new Error(`Verify error: ${JSON.stringify(verifyData)}`);
      }

      const orderId = verifyData.metadata?.order_id;
      const status = verifyData.status;

      if (status === "COMPLETED" && orderId) {
        // Update order payment status
        await adminSupabase
          .from("orders")
          .update({ payment_status: "paid" })
          .eq("id", orderId);

        // Assign keys via the assign-keys function logic
        const { data: orderItems } = await adminSupabase
          .from("order_items")
          .select("id, product_id, quantity")
          .eq("order_id", orderId)
          .is("assigned_key_id", null);

        const assignedKeys: { item_id: string; key: string }[] = [];

        for (const item of orderItems || []) {
          const { data: availableKey } = await adminSupabase
            .from("product_keys")
            .select("id, license_key")
            .eq("product_id", item.product_id)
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

        // Check if all delivered
        const { data: remaining } = await adminSupabase
          .from("order_items")
          .select("id")
          .eq("order_id", orderId)
          .is("assigned_key_id", null);

        if (!remaining || remaining.length === 0) {
          await adminSupabase
            .from("orders")
            .update({ delivery_status: "delivered" })
            .eq("id", orderId);
        }

        return new Response(
          JSON.stringify({
            success: true,
            status: "COMPLETED",
            assigned_keys: assignedKeys,
            order_id: orderId,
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
    console.error("UddoktaPay error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
