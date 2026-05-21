import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// In-memory cache for exchange rates
let cachedRates: Record<string, number> | null = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 6 * 60 * 60 * 1000; // 6 hours

const SUPPORTED_CURRENCIES = ["USD", "BDT", "EUR", "GBP", "INR", "CAD", "AUD"];

// Fallback rates in case API fails (approximate)
const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  BDT: 110,
  EUR: 0.92,
  GBP: 0.79,
  INR: 83.5,
  CAD: 1.36,
  AUD: 1.53,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const now = Date.now();

    // Return cached rates if still valid
    if (cachedRates && now - cacheTimestamp < CACHE_DURATION) {
      return new Response(
        JSON.stringify({ rates: cachedRates, cached: true, supported: SUPPORTED_CURRENCIES }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch fresh rates from free API (no key needed)
    const response = await fetch("https://open.er-api.com/v6/latest/USD");

    if (!response.ok) {
      console.error(`Exchange rate API failed: ${response.status}`);
      // Use fallback rates
      return new Response(
        JSON.stringify({ rates: FALLBACK_RATES, cached: false, fallback: true, supported: SUPPORTED_CURRENCIES }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();

    if (data.result !== "success" || !data.rates) {
      return new Response(
        JSON.stringify({ rates: FALLBACK_RATES, cached: false, fallback: true, supported: SUPPORTED_CURRENCIES }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Filter to supported currencies only
    const filteredRates: Record<string, number> = {};
    for (const currency of SUPPORTED_CURRENCIES) {
      filteredRates[currency] = data.rates[currency] || FALLBACK_RATES[currency] || 1;
    }

    // Update cache
    cachedRates = filteredRates;
    cacheTimestamp = now;

    return new Response(
      JSON.stringify({ rates: filteredRates, cached: false, supported: SUPPORTED_CURRENCIES }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Exchange rate error:", error);
    return new Response(
      JSON.stringify({ rates: FALLBACK_RATES, cached: false, fallback: true, supported: SUPPORTED_CURRENCIES }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
