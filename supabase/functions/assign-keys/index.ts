import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { order_id } = await req.json();
    if (!order_id) {
      return new Response(JSON.stringify({ error: "order_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get order items without assigned keys
    const { data: orderItems, error: itemsError } = await supabase
      .from("order_items")
      .select("id, product_id, quantity, pricing_plan")
      .eq("order_id", order_id)
      .is("assigned_key_id", null);

    if (itemsError) throw itemsError;
    if (!orderItems || orderItems.length === 0) {
      return new Response(JSON.stringify({ message: "No items need keys" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const assignedKeys: { item_id: string; key: string }[] = [];

    for (const item of orderItems) {
      // Map pricing_plan to plan_type for key matching
      const planType = item.pricing_plan || "one_time";

      // Find first available key for this product AND matching plan type
      const { data: availableKey, error: keyError } = await supabase
        .from("product_keys")
        .select("id, license_key")
        .eq("product_id", item.product_id)
        .eq("status", "available")
        .eq("plan_type", planType)
        .limit(1)
        .single();

      if (keyError || !availableKey) {
        console.log(`No available ${planType} key for product ${item.product_id}`);
        continue;
      }

      // Mark key as sold
      await supabase
        .from("product_keys")
        .update({ status: "sold" })
        .eq("id", availableKey.id);

      // Assign key to order item
      await supabase
        .from("order_items")
        .update({
          assigned_key_id: availableKey.id,
          assigned_key: availableKey.license_key,
        })
        .eq("id", item.id);

      assignedKeys.push({ item_id: item.id, key: availableKey.license_key });
    }

    // Check if all items have keys assigned
    const { data: remainingItems } = await supabase
      .from("order_items")
      .select("id")
      .eq("order_id", order_id)
      .is("assigned_key_id", null);

    const allAssigned = !remainingItems || remainingItems.length === 0;

    if (allAssigned) {
      await supabase
        .from("orders")
        .update({ delivery_status: "delivered", payment_status: "paid" })
        .eq("id", order_id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        assigned_keys: assignedKeys,
        all_delivered: allAssigned,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error assigning keys:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
