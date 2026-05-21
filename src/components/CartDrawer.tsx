import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/contexts/CartContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const CartDrawer = () => {
  const { items, isCartOpen, setIsCartOpen, updateQuantity, removeFromCart, totalItems, totalPrice } = useCart();
  const { formatPrice, formatBDT } = useCurrency();

  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent className="w-full sm:max-w-md bg-background border-border flex flex-col">
        <SheetHeader>
          <SheetTitle className="font-display text-xl">
            Your Cart <span className="text-muted-foreground text-sm font-normal">({totalItems} items)</span>
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-muted-foreground">
            <ShoppingBag size={48} className="opacity-30" />
            <p className="text-sm">Your cart is empty</p>
            <button onClick={() => setIsCartOpen(false)} className="text-sm text-primary hover:underline">
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 mt-4">
              <AnimatePresence>
                {items.map((item) => {
                  const price = parseFloat(item.product.price.replace(/[^0-9.]/g, "")) || 0;
                  return (
                    <motion.div
                      key={item.product.id}
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex gap-3 rounded-xl bg-secondary p-3"
                    >
                      <img src={item.product.image} alt={item.product.name} loading="lazy" decoding="async" className="h-20 w-20 rounded-lg object-cover" />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-display text-sm font-semibold truncate">{item.product.name}</h4>
                        <p className="text-xs text-muted-foreground capitalize">{item.product.category}</p>
                        <p className="text-sm font-bold text-primary mt-1">
                          {formatPrice(price)} <span className="text-xs font-normal text-muted-foreground">({formatBDT(price)})</span>
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="h-6 w-6 rounded-md bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                            <Minus size={12} />
                          </button>
                          <span className="text-xs font-medium w-5 text-center">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="h-6 w-6 rounded-md bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                            <Plus size={12} />
                          </button>
                          <button onClick={() => removeFromCart(item.product.id)} className="ml-auto h-6 w-6 rounded-md flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            <div className="border-t border-border pt-4 mt-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total</span>
                <div className="text-right">
                  <span className="font-display text-lg font-bold text-primary">{formatPrice(totalPrice)}</span>
                  <span className="text-xs text-muted-foreground ml-1.5">({formatBDT(totalPrice)})</span>
                </div>
              </div>
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 font-display text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98]"
              >
                View Cart & Checkout
              </Link>
              <button onClick={() => setIsCartOpen(false)} className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors">
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartDrawer;
