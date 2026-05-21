import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useCheckout } from "@/hooks/useCheckout";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft, ShieldCheck, Package } from "lucide-react";
import CurrencyBadge from "@/components/CurrencyBadge";
import CouponInput from "@/components/CouponInput";
import PaymentInfoSection from "@/components/PaymentInfoSection";
import PaymentDetailsForm from "@/components/PaymentDetailsForm";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

const Cart = () => {
  const { items, updateQuantity, removeFromCart, totalPrice, totalItems } = useCart();
  const { user } = useAuth();
  const { formatPrice, formatBDT } = useCurrency();
  const { processCheckout, loading } = useCheckout();
  const [agreedToTos, setAgreedToTos] = useState(false);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const navigate = useNavigate();

  const discountAmount = totalPrice * (couponDiscount / 100);
  const finalPrice = totalPrice - discountAmount;

  const handleManualPaymentSubmit = async (paymentMethod: string, paymentNumber: string, email: string, transactionId?: string) => {
    if (!user) {
      toast.error("Please sign in to checkout");
      navigate("/auth");
      return;
    }
    if (!agreedToTos) {
      toast.error("Please accept the Terms of Service to proceed.");
      return;
    }
    await processCheckout(paymentMethod, paymentNumber, email, transactionId, couponCode || undefined, couponDiscount, discountAmount, finalPrice);
  };

  const getItemPrice = (item: typeof items[0]) => {
    return parseFloat(item.product.price.replace(/[^0-9.]/g, "")) || 0;
  };

  return (
    <PageTransition>
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-4xl">
          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <Link to="/products" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors mb-5 group">
              <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" /> Continue Shopping
            </Link>
            <h1 className="font-display text-4xl font-bold">
              Shopping <span className="text-gradient-pink">Cart</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{totalItems} {totalItems === 1 ? "item" : "items"} in your cart</p>
          </motion.div>

          {items.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-24 rounded-2xl bg-secondary/30 border border-border">
              <div className="h-20 w-20 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-5">
                <ShoppingBag size={36} className="text-muted-foreground/40" />
              </div>
              <p className="text-muted-foreground font-medium mb-1">Your cart is empty</p>
              <p className="text-xs text-muted-foreground/60 mb-6">Browse our products and add items to get started</p>
              <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-primary px-7 py-3 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all glow-pink-sm">
                Browse Products
              </Link>
            </motion.div>
          ) : (
            <div className="grid lg:grid-cols-5 gap-6">
              {/* Left Side - Products + Payment Info */}
              <div className="lg:col-span-3 space-y-5">
                {/* Cart Items */}
                <div className="space-y-3">
                  <AnimatePresence>
                    {items.map((item, i) => (
                      <motion.div
                        key={item.product.id}
                        layout
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -30 }}
                        transition={{ delay: i * 0.04 }}
                        className="rounded-xl bg-secondary/50 border border-border p-4 hover:border-primary/15 transition-all group"
                      >
                        <div className="flex gap-4">
                          <div className="relative flex-shrink-0">
                            <img
                              src={item.product.image}
                              alt={item.product.name}
                              loading="lazy"
                              decoding="async"
                              className="h-24 w-24 rounded-xl object-cover border border-border"
                            />
                            {item.selectedPlan && (
                              <span className="absolute -top-1.5 -right-1.5 text-[9px] px-1.5 py-0.5 rounded-md bg-primary text-primary-foreground font-bold uppercase tracking-wider">
                                {item.selectedPlan}
                              </span>
                            )}
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <h3 className="font-display text-sm font-bold truncate group-hover:text-primary transition-colors">
                                {item.product.name}
                              </h3>
                              <p className="text-xs text-muted-foreground capitalize mt-0.5 flex items-center gap-1">
                                <Package size={10} /> {item.product.category}
                              </p>
                            </div>

                            <div className="flex items-end justify-between mt-3">
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                  className="h-8 w-8 rounded-lg bg-muted/80 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="text-sm font-bold w-8 text-center font-display">{item.quantity}</span>
                                <button
                                  onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                  className="h-8 w-8 rounded-lg bg-muted/80 flex items-center justify-center hover:bg-muted transition-colors active:scale-95"
                                >
                                  <Plus size={13} />
                                </button>
                              </div>

                              <div className="text-right">
                                <p className="font-display text-lg font-bold text-primary">
                                  {formatPrice(getItemPrice(item) * item.quantity)}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  ({formatBDT(getItemPrice(item) * item.quantity)})
                                </p>
                                {item.quantity > 1 && (
                                  <p className="text-[10px] text-muted-foreground">
                                    {formatPrice(getItemPrice(item))} each
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            className="self-start p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-50 group-hover:opacity-100"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Payment Info - Send To + Warning */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <PaymentInfoSection />
                </motion.div>
              </div>

              {/* Right Side - Order Summary + Payment Details */}
              <div className="lg:col-span-2">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="rounded-2xl bg-secondary/60 border border-border p-5 space-y-4 sticky top-28"
                >
                  <h3 className="font-display text-base font-bold flex items-center gap-2">
                    <ShieldCheck size={16} className="text-primary" /> Order Summary
                  </h3>

                  <div className="space-y-2">
                    {items.map(item => (
                      <div key={item.product.id} className="flex justify-between text-xs">
                        <span className="text-muted-foreground truncate pr-3 max-w-[60%]">
                          {item.product.name} × {item.quantity}
                        </span>
                        <span className="font-medium flex-shrink-0">{formatPrice(getItemPrice(item) * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <CouponInput
                    onApply={(code, discount) => { setCouponCode(code); setCouponDiscount(discount); }}
                    onRemove={() => { setCouponCode(null); setCouponDiscount(0); }}
                    appliedCode={couponCode}
                    appliedDiscount={couponDiscount}
                  />

                  <div className="border-t border-border pt-3 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="font-medium">{formatPrice(totalPrice)}</span>
                    </div>
                    {couponCode && (
                      <div className="flex justify-between text-xs">
                        <span className="text-green-400">Discount ({couponDiscount}%)</span>
                        <span className="text-green-400 font-medium">-{formatPrice(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-1">
                      <span className="font-display text-sm font-semibold">Total</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-xl font-bold text-primary">{formatPrice(finalPrice)}</span>
                        <span className="text-xs text-muted-foreground">({formatBDT(finalPrice)})</span>
                      </div>
                    </div>
                  </div>

                  {!user && (
                    <div className="rounded-lg bg-yellow-500/10 border border-yellow-500/20 p-2.5 text-[11px] text-yellow-400 flex items-center gap-2">
                      <ShieldCheck size={13} className="flex-shrink-0" />
                      Please <Link to="/auth" className="underline font-semibold mx-0.5">sign in</Link> to checkout.
                    </div>
                  )}

                  {/* Divider */}
                  <div className="border-t border-border" />

                  {/* TOS Checkbox */}
                  <div className="flex items-start gap-2 rounded-lg bg-muted/30 p-2.5">
                    <Checkbox
                      id="tos"
                      checked={agreedToTos}
                      onCheckedChange={(checked) => setAgreedToTos(checked === true)}
                      className="mt-0.5"
                    />
                    <label htmlFor="tos" className="text-[11px] text-muted-foreground leading-relaxed cursor-pointer">
                      I agree to the <Link to="/terms" className="text-primary hover:underline font-medium">Terms of Service</Link> and <Link to="/privacy" className="text-primary hover:underline font-medium">Privacy Policy</Link>
                    </label>
                  </div>

                  {/* Payment Details Form */}
                  <PaymentDetailsForm
                    onSubmit={handleManualPaymentSubmit}
                    loading={loading}
                    disabled={!agreedToTos || !user}
                  />
                </motion.div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
    </PageTransition>
  );
};

export default Cart;
