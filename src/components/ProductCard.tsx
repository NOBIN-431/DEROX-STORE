import { motion } from "framer-motion";
import { Product } from "@/data/products";
import { ShoppingCart, Sparkles } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import OptimizedImage from "@/components/OptimizedImage";

interface ProductCardProps {
  product: Product;
  index?: number;
  onViewDetails?: (product: Product) => void;
}

const ProductCard = ({ product, index = 0, onViewDetails }: ProductCardProps) => {
  const { addToCart } = useCart();
  const { formatPrice, formatBDT } = useCurrency();
  const numericPrice = parseFloat(product.price.replace(/[^0-9.]/g, "")) || 0;
  const categoryLabel =
    product.category === "fivem" ? "FiveM" : product.category === "gtav" ? "GTA V" : product.category;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.06 }}
      onClick={() => onViewDetails?.(product)}
      className="glass-card group relative overflow-hidden cursor-pointer flex flex-col"
    >
      {/* Image area - centered, padded, glassy */}
      <div className="relative p-6 pb-3">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-secondary/40 to-background/60">
          {/* soft pink halo behind image */}
          <div
            className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, hsl(327 100% 50% / 0.25), transparent 65%)",
            }}
          />
          <OptimizedImage
            src={product.image}
            alt={product.name}
            priority={index < 4}
            className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        </div>

        {/* Tag */}
        {product.tag && (
          <span className="tag-pill absolute top-9 left-9">
            <Sparkles size={10} /> {product.tag}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col px-6 pb-6 pt-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary/80 mb-1.5">
          {categoryLabel}
        </span>

        <h3 className="font-display text-base md:text-lg font-bold uppercase tracking-tight text-foreground leading-snug mb-3 line-clamp-2 group-hover:text-gradient-pink transition-all">
          {product.name}
        </h3>

        <div className="mt-auto flex items-end justify-between gap-3 pt-3 border-t border-white/[0.06]">
          <div className="flex flex-col">
            <span className="font-display text-lg font-bold text-primary leading-none">
              {formatPrice(numericPrice)}
            </span>
            <span className="text-[11px] text-muted-foreground mt-1">
              {formatBDT(numericPrice)}
            </span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product);
            }}
            className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/40 flex items-center justify-center text-primary transition-all duration-300 hover:bg-primary hover:text-primary-foreground hover:shadow-[0_0_20px_hsl(var(--primary)/0.6)] active:scale-90"
            title="Add to Cart"
          >
            <ShoppingCart size={15} />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
