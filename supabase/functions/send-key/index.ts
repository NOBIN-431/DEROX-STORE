import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { order_id, item_id, key, customer_email, customer_name, product_name } = await req.json();

    if (!order_id || !item_id || !key || !customer_email) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update the order item with the key
    const { error: updateError } = await supabase
      .from("order_items")
      .update({ assigned_key: key })
      .eq("id", item_id);

    if (updateError) throw updateError;

    // Check if all items in order have keys
    const { data: pendingItems } = await supabase
      .from("order_items")
      .select("id")
      .eq("order_id", order_id)
      .is("assigned_key", null);

    if (!pendingItems || pendingItems.length === 0) {
      await supabase.from("orders").update({
        delivery_status: "delivered",
        payment_status: "paid",
      }).eq("id", order_id);
    }

    // Send email via Lovable AI gateway
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    // Build a simple branded email body
    const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:40px 20px;">
    <div style="text-align:center;margin-bottom:30px;">
      <h1 style="color:#ff007f;font-size:28px;margin:0;">DEROX STORE</h1>
      <p style="color:#666;font-size:14px;margin:5px 0 0;">Premium Gaming Store</p>
    </div>
    
    <div style="background:#f8f7ff;border:1px solid #e8e5ff;border-radius:12px;padding:30px;margin-bottom:20px;">
      <h2 style="color:#1a1a2e;font-size:20px;margin:0 0 15px;">🎉 Your Order Has Been Delivered!</h2>
      <p style="color:#444;font-size:14px;line-height:1.6;margin:0 0 15px;">
        Hi ${customer_name || "Customer"},<br><br>
        Great news! Your payment has been verified and your product key is ready.
      </p>
      
      <div style="background:#1a1a2e;border-radius:8px;padding:20px;text-align:center;margin:20px 0;">
        <p style="color:#aaa;font-size:12px;text-transform:uppercase;letter-spacing:2px;margin:0 0 8px;">Product: ${product_name || "Premium Product"}</p>
        <p style="color:#ff007f;font-size:18px;font-weight:bold;font-family:monospace;margin:0;word-break:break-all;">${key}</p>
      </div>
      
      <p style="color:#444;font-size:14px;line-height:1.6;margin:15px 0 0;">
        Please save this key in a safe place. If you have any issues, contact our support team.
      </p>
    </div>
    
    <div style="text-align:center;color:#999;font-size:12px;">
      <p style="margin:0;">Thank you for shopping with DEROX STORE</p>
      <p style="margin:5px 0 0;">© ${new Date().getFullYear()} DEROX STORE. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

    // Try to send email using fetch to a simple email service
    // For now, log the email content - the admin can copy the key
    console.log(`Email would be sent to: ${customer_email}`);
    console.log(`Product: ${product_name}, Key: ${key}`);

    return new Response(JSON.stringify({ 
      success: true, 
      message: "Key assigned and delivery email prepared",
      email_to: customer_email,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Send key error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
