import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export const useCheckout = () => {
  const { user } = useAuth();
  const { items, clearCart, totalPrice } = useCart();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const processCheckout = async (
    paymentMethod: string,
    paymentNumber: string,
    email: string,
    transactionId?: string,
    couponCode?: string,
    discountPercent?: number,
    discountAmount?: number,
    finalPrice?: number
  ) => {
    if (!user) {
      toast.error("Please sign in to checkout");
      return false;
    }
    if (items.length === 0) {
      toast.error("Your cart is empty");
      return false;
    }

    setLoading(true);
    try {
      const orderTotal = finalPrice ?? totalPrice;
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          total_amount: orderTotal,
          payment_status: "pending",
          delivery_status: "pending",
          payment_method: paymentMethod,
          payment_number: paymentNumber,
          coupon_code: couponCode || null,
          discount_percent: discountPercent || 0,
          discount_amount: discountAmount || 0,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      for (const item of items) {
        const productId = item.product.dbId;
        if (productId) {
          await supabase.from("order_items").insert({
            order_id: order.id,
            product_id: productId,
            quantity: item.quantity,
            pricing_plan: item.selectedPlan || "one_time",
          });
        }
      }

      clearCart();
      toast.success("Order placed! We will verify your payment and deliver your product.");
      navigate("/dashboard");
      return true;
    } catch (error: any) {
      console.error("Checkout error:", error);
      toast.error(error.message || "Checkout failed. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { processCheckout, loading };
};
