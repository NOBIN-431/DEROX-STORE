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
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sheetsApiKey = Deno.env.get("GOOGLE_SHEETS_API_KEY");
    const spreadsheetId = Deno.env.get("GOOGLE_SPREADSHEET_ID");

    if (!sheetsApiKey || !spreadsheetId) {
      return new Response(
        JSON.stringify({
          error: "Google Sheets not configured. Please add GOOGLE_SHEETS_API_KEY and GOOGLE_SPREADSHEET_ID secrets.",
          instructions: "1. Create a Google Cloud project and enable the Sheets API. 2. Create a service account and download the JSON key. 3. Share your spreadsheet with the service account email. 4. Add the private key as GOOGLE_SHEETS_API_KEY and the spreadsheet ID as GOOGLE_SPREADSHEET_ID.",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Fetch orders with items
    const { data: orders, error: ordersErr } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (ordersErr) throw ordersErr;

    const rows: string[][] = [
      ["Order ID", "Customer Email", "Total", "Payment Status", "Delivery Status", "Product", "Key Assigned", "Date"],
    ];

    for (const order of orders || []) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("email")
        .eq("user_id", order.user_id)
        .single();

      const { data: items } = await supabase
        .from("order_items")
        .select("product_id, assigned_key, quantity")
        .eq("order_id", order.id);

      if (!items || items.length === 0) {
        rows.push([
          order.id.slice(0, 8),
          profile?.email || "—",
          `$${Number(order.total_amount).toFixed(2)}`,
          order.payment_status,
          order.delivery_status,
          "—",
          "—",
          new Date(order.created_at).toLocaleDateString(),
        ]);
      } else {
        for (const item of items) {
          const { data: product } = await supabase
            .from("products")
            .select("name")
            .eq("id", item.product_id)
            .single();

          rows.push([
            order.id.slice(0, 8),
            profile?.email || "—",
            `$${Number(order.total_amount).toFixed(2)}`,
            order.payment_status,
            order.delivery_status,
            product?.name || item.product_id.slice(0, 8),
            item.assigned_key || "Pending",
            new Date(order.created_at).toLocaleDateString(),
          ]);
        }
      }
    }

    // Parse service account key
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(sheetsApiKey);
    } catch {
      return new Response(
        JSON.stringify({ error: "GOOGLE_SHEETS_API_KEY must be a valid JSON service account key" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create JWT for Google API auth
    const jwt = await createGoogleJWT(serviceAccount);

    // Get access token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      throw new Error(`Failed to get access token: ${JSON.stringify(tokenData)}`);
    }

    // Clear sheet and write data
    const sheetName = "Orders";
    const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A:H:clear`;
    await fetch(clearUrl, {
      method: "POST",
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheetName}!A1?valueInputOption=RAW`;
    const writeRes = await fetch(writeUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values: rows }),
    });

    if (!writeRes.ok) {
      const errBody = await writeRes.text();
      throw new Error(`Sheets API error [${writeRes.status}]: ${errBody}`);
    }

    return new Response(
      JSON.stringify({ message: `Synced ${rows.length - 1} order rows to Google Sheets`, success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Sync error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// Helper: Create a signed JWT for Google service account auth
async function createGoogleJWT(serviceAccount: { client_email: string; private_key: string }) {
  const header = { alg: "RS256", typ: "JWT" };
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };

  const encode = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  const headerB64 = encode(header);
  const payloadB64 = encode(payload);
  const unsignedToken = `${headerB64}.${payloadB64}`;

  // Import PEM private key
  const pemContents = serviceAccount.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s/g, "");

  const binaryKey = Uint8Array.from(atob(pemContents), c => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    "pkcs8",
    binaryKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    new TextEncoder().encode(unsignedToken)
  );

  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return `${unsignedToken}.${signatureB64}`;
}
