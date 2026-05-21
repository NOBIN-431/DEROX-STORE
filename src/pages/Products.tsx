import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDownAZ, ArrowUpAZ, TrendingUp, Sparkles, Loader2 } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import ProductDetailModal from "@/components/ProductDetailModal";
import { categories, type CategoryId, type Product } from "@/data/products";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

type SortOption = "default" | "price-asc" | "price-desc" | "popular";

const sortOptions: { id: SortOption; label: string; icon: typeof ArrowDownAZ }[] = [
  { id: "default", label: "Default", icon: Sparkles },
  { id: "price-asc", label: "Price ↑", icon: ArrowDownAZ },
  { id: "price-desc", label: "Price ↓", icon: ArrowUpAZ },
  { id: "popular", label: "Popular", icon: TrendingUp },
];

const parsePrice = (price: string) => parseFloat(price.replace(/[^0-9.]/g, "")) || 0;

const Products = () => {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("all");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (data) {
        const mapped: Product[] = data.map((p: any, i: number) => ({
          id: i + 1000,
          dbId: p.id,
          name: p.name,
          price: `$${p.price}`,
          category: p.category,
          image: p.image_url || "",
          description: p.description || "",
          tag: undefined,
          has_plans: p.has_plans || false,
          price_weekly: p.price_weekly || 0,
          price_monthly: p.price_monthly || 0,
          price_lifetime: p.price_lifetime || 0,
        }));
        setProducts(mapped);
      }
      setLoading(false);
    };
    fetchProducts();
  }, []);

  let filtered =
    activeCategory === "all"
      ? [...products]
      : products.filter((p) => p.category === activeCategory);

  if (sortBy === "price-asc") filtered.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
  else if (sortBy === "price-desc") filtered.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
  else if (sortBy === "popular") filtered.sort((a, b) => (a.tag ? -1 : 1) - (b.tag ? -1 : 1));

  return (
    <PageTransition>
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <h1 className="font-display text-4xl font-bold mb-2">All <span className="text-gradient-pink">Products</span></h1>
            <p className="text-muted-foreground">Browse our full collection of premium gaming gear.</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex flex-wrap gap-2 mb-6">
            {categories.map((cat) => (
              <button key={cat.id} onClick={() => setActiveCategory(cat.id)} className={`px-5 py-2.5 rounded-xl text-sm font-semibold font-display uppercase tracking-wider transition-all duration-300 ${activeCategory === cat.id ? "bg-primary text-primary-foreground glow-pink" : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"}`}>
                {cat.label}
              </button>
            ))}
          </motion.div>

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="flex items-center gap-2 mb-8">
            <span className="text-xs text-muted-foreground mr-1">Sort:</span>
            {sortOptions.map((opt) => (
              <button key={opt.id} onClick={() => setSortBy(opt.id)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${sortBy === opt.id ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                {opt.label}
              </button>
            ))}
          </motion.div>

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div key={activeCategory + sortBy} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((product, i) => (
                  <ProductCard key={product.id} product={product} index={i} onViewDetails={setSelectedProduct} />
                ))}
              </motion.div>
            </AnimatePresence>
          )}

          {!loading && filtered.length === 0 && (
            <p className="text-center text-muted-foreground mt-16">No products found in this category.</p>
          )}
        </div>
      </main>
      <Footer />
      <ProductDetailModal product={selectedProduct} open={!!selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
    </PageTransition>
  );
};

export default Products;
