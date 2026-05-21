
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_percent numeric NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage coupons" ON public.coupons
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can read active coupons" ON public.coupons
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Add coupon fields to orders table
ALTER TABLE public.orders
  ADD COLUMN coupon_code text DEFAULT NULL,
  ADD COLUMN discount_percent numeric DEFAULT 0,
  ADD COLUMN discount_amount numeric DEFAULT 0;
