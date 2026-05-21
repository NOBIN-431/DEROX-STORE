import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Product } from "@/data/products";
import { useCart } from "@/contexts/CartContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { ShoppingCart, X } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import OptimizedImage from "@/components/OptimizedImage";

interface ProductDetailModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}

const productDescriptions: Record<string, string> = {
  fivem: "Premium FiveM product for the ultimate roleplay experience. Fully configured and ready to use with top-tier server compatibility.",
  roblox: "Unlock the full Roblox experience with this premium product. Verified, secure, and delivered instantly.",
  minecraft: "Elevate your Minecraft adventure with premium tools and access. Compatible with all major servers.",
  gtav: "Dominate GTA V with this premium product. Full access, modded features, and instant delivery.",
  premium: "Our exclusive premium tier offering. The best value with maximum features and priority support.",
};

const ProductDetailModal = ({ product, open, onClose }: ProductDetailModalProps) => {
  const { addToCart } = useCart();
  const { formatPrice, formatBDT } = useCurrency();
  const [quantity, setQuantity] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);

  if (!product) return null;

  const hasPlans = product.has_plans && (product.price_weekly || product.price_monthly || product.price_lifetime);

  const getPlanPrice = () => {
    if (!hasPlans || !selectedPlan) return product.price;
    if (selectedPlan === "weekly") return `${product.price_weekly}`;
    if (selectedPlan === "monthly") return `${product.price_monthly}`;
    if (selectedPlan === "lifetime") return `${product.price_lifetime}`;
    return product.price;
  };

  const getPlanPriceNumeric = () => {
    if (!hasPlans || !selectedPlan) return parseFloat(product.price.replace(/[^0-9.]/g, "")) || 0;
    if (selectedPlan === "weekly") return product.price_weekly || 0;
    if (selectedPlan === "monthly") return product.price_monthly || 0;
    if (selectedPlan === "lifetime") return product.price_lifetime || 0;
    return parseFloat(product.price.replace(/[^0-9.]/g, "")) || 0;
  };

  const handleAddToCart = () => {
    const productWithPlanPrice = hasPlans && selectedPlan
      ? { ...product, price: getPlanPrice() }
      : product;
    for (let i = 0; i < quantity; i++) {
      addToCart(productWithPlanPrice, selectedPlan);
    }
    setQuantity(1);
    setSelectedPlan(undefined);
    onClose();
  };

  const PriceWithBDT = ({ amount, className = "" }: { amount: number; className?: string }) => (
    <span className={className}>
      <span className="font-bold text-primary">{formatPrice(amount)}</span>
      <span className="text-muted-foreground text-xs ml-1">({formatBDT(amount)})</span>
    </span>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); setSelectedPlan(undefined); } }}>
      <DialogContent className="sm:max-w-2xl glass-panel border-white/10 p-0 overflow-hidden rounded-2xl">
        <DialogTitle className="sr-only">{product.name}</DialogTitle>
        <button onClick={onClose} className="absolute right-4 top-4 z-20 rounded-full bg-white/[0.06] border border-white/10 p-2 text-muted-foreground hover:text-foreground hover:bg-primary/20 hover:border-primary/40 transition-all">
          <X size={16} />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="relative aspect-square overflow-hidden bg-gradient-to-br from-secondary/40 to-background/80 p-4 sm:p-6">
            <div
              className="absolute inset-0 opacity-60"
              style={{ background: "radial-gradient(circle at 50% 50%, hsl(327 100% 50% / 0.18), transparent 70%)" }}
            />
            <OptimizedImage src={product.image} alt={product.name} priority className="relative h-full w-full object-cover rounded-xl" />
            {product.tag && (
              <span className="tag-pill absolute top-7 left-7">{product.tag}</span>
            )}
          </motion.div>

          <div className="p-6 flex flex-col">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary mb-2">
              {product.category === "fivem" ? "FiveM" : product.category === "gtav" ? "GTA V" : product.category}
            </span>
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight mb-3">{product.name}</h2>
            <div className="mb-4 flex-1 max-h-64 overflow-y-auto rounded-lg bg-secondary/40 border border-white/[0.06] p-3">
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap break-words">
                {product.description?.trim()
                  ? product.description
                  : (productDescriptions[product.category] || "Premium gaming product with instant delivery and top-tier quality.")}
              </p>
            </div>

            <div className="space-y-4">
              {hasPlans && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Select Plan</span>
                  <div className="grid grid-cols-3 gap-2">
                    {product.price_weekly ? (
                      <button
                        onClick={() => setSelectedPlan("weekly")}
                        className={`rounded-lg border p-2 text-center transition-all ${
                          selectedPlan === "weekly" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                        }`}
                      >
                        <div className="text-[10px] uppercase font-semibold">Weekly</div>
                        <div className="text-sm font-bold">{formatPrice(product.price_weekly || 0)}</div>
                        <div className="text-[10px] text-muted-foreground">{formatBDT(product.price_weekly || 0)}</div>
                      </button>
                    ) : null}
                    {product.price_monthly ? (
                      <button
                        onClick={() => setSelectedPlan("monthly")}
                        className={`rounded-lg border p-2 text-center transition-all ${
                          selectedPlan === "monthly" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                        }`}
                      >
                        <div className="text-[10px] uppercase font-semibold">Monthly</div>
                        <div className="text-sm font-bold">{formatPrice(product.price_monthly || 0)}</div>
                        <div className="text-[10px] text-muted-foreground">{formatBDT(product.price_monthly || 0)}</div>
                      </button>
                    ) : null}
                    {product.price_lifetime ? (
                      <button
                        onClick={() => setSelectedPlan("lifetime")}
                        className={`rounded-lg border p-2 text-center transition-all ${
                          selectedPlan === "lifetime" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary/50"
                        }`}
                      >
                        <div className="text-[10px] uppercase font-semibold">Lifetime</div>
                        <div className="text-sm font-bold">{formatPrice(product.price_lifetime || 0)}</div>
                        <div className="text-[10px] text-muted-foreground">{formatBDT(product.price_lifetime || 0)}</div>
                      </button>
                    ) : null}
                  </div>
                </div>
              )}

              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-primary">{formatPrice(getPlanPriceNumeric())}</span>
                <span className="text-sm text-muted-foreground">({formatBDT(getPlanPriceNumeric())})</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">Qty:</span>
                <div className="flex items-center rounded-lg bg-secondary border border-border">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-3 py-2 text-sm hover:text-primary transition-colors">-</button>
                  <span className="px-3 py-2 text-sm font-medium min-w-[2rem] text-center">{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className="px-3 py-2 text-sm hover:text-primary transition-colors">+</button>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={hasPlans && !selectedPlan}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 font-display text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] glow-pink disabled:opacity-50"
              >
                <ShoppingCart size={16} />
                {hasPlans && !selectedPlan ? "Select a Plan" : "Add to Cart"}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProductDetailModal;
