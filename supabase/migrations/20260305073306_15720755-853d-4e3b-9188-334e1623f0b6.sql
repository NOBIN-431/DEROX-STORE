
-- Add payment_number and payment_method to orders for manual verification
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_number text DEFAULT '';

-- Add flexible pricing columns to products
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price_weekly numeric DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price_monthly numeric DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price_lifetime numeric DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS has_plans boolean DEFAULT false;

-- Add pricing_plan to order_items so we know which plan the customer chose
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS pricing_plan text DEFAULT 'one_time';
