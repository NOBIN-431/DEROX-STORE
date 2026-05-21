
-- Allow users to delete their own orders ONLY if payment is NOT 'paid'
CREATE POLICY "Users can delete own unpaid orders"
ON public.orders
FOR DELETE
TO authenticated
USING (
  auth.uid() = user_id
  AND payment_status != 'paid'
);

-- Allow users to delete order items for their own unpaid orders
CREATE POLICY "Users can delete items of own unpaid orders"
ON public.order_items
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.orders
    WHERE orders.id = order_items.order_id
    AND orders.user_id = auth.uid()
    AND orders.payment_status != 'paid'
  )
);
