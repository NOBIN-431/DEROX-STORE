import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Zap, Shield, Truck, Star, MessageCircle, Sparkles, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCurrency } from "@/contexts/CurrencyContext";
import ProductCard from "@/components/ProductCard";
import ProductDetailModal from "@/components/ProductDetailModal";
import { type Product } from "@/data/products";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import AnimatedBackground from "@/components/AnimatedBackground";
import ReviewsMarquee from "@/components/ReviewsMarquee";

const features = [
  { icon: Zap, title: "Instant Delivery", desc: "Keys delivered within seconds of payment confirmation." },
  { icon: Shield, title: "100% Secure", desc: "End-to-end encrypted transactions you can trust." },
  { icon: Truck, title: "Auto Key System", desc: "Fully automated license key dispatch, 24/7." },
  { icon: Star, title: "Premium Quality", desc: "Hand-picked products tested for performance." },
];

const Index = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const fetchProducts = async () => {
      const { data } = await supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(4);

      if (data) {
        setFeaturedProducts(
          data.map((p, i) => ({
            id: i + 1,
            dbId: p.id,
            name: p.name,
            price: String(p.price),
            category: p.category,
            image: p.image_url || "",
            description: p.description || "",
            has_plans: p.has_plans || false,
            price_weekly: p.price_weekly || undefined,
            price_monthly: p.price_monthly || undefined,
            price_lifetime: p.price_lifetime || undefined,
          }))
        );
      }
    };
    fetchProducts();
  }, []);

  return (
    <PageTransition>
      <div className="min-h-screen bg-background relative">
        <Navbar />

        {/* ═══════ HERO ═══════ */}
        <section className="relative min-h-screen flex items-center justify-center pt-24 pb-20 overflow-hidden">
          <AnimatedBackground />

          <div className="relative z-10 text-center px-6 max-w-3xl mx-auto">
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 backdrop-blur-md px-4 py-1.5 mb-10 text-xs font-medium text-primary/90"
            >
              <Sparkles size={12} className="text-primary" />
              <span className="tracking-wide">Premium Gaming Marketplace</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-6xl sm:text-7xl md:text-[8.5rem] font-bold tracking-tight mb-8 leading-[0.9]"
            >
              <span className="text-neon">DEROX</span>{" "}
              <span className="text-gradient-pink">STORE</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-base sm:text-lg md:text-xl text-muted-foreground/90 mb-12 max-w-xl mx-auto leading-relaxed font-light"
            >
              Premium digital products, instant key delivery, and elite-grade
              performance — all in one place.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <Link
                to="/products"
                className="btn-neon group inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-semibold tracking-wide hover:scale-[1.04] transition-transform"
              >
                <span>Explore Products</span>
                <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link
                to="/status"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-md px-8 py-3.5 text-sm font-semibold tracking-wide text-foreground/90 transition-all duration-300 hover:text-foreground hover:border-primary/50 hover:bg-white/[0.06] hover:scale-[1.04]"
              >
                <Activity size={15} />
                View Status
              </Link>
              <a
                href="https://discord.gg/your-server"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold tracking-wide text-white transition-all duration-300 hover:brightness-110 hover:shadow-[0_0_28px_rgba(88,101,242,0.6)] hover:scale-[1.04]"
                style={{ backgroundColor: "#5865F2" }}
              >
                <MessageCircle size={16} />
                Join Discord
              </a>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.55 }}
              className="flex items-center justify-center gap-10 sm:gap-16 mt-20"
            >
              {[
                { value: "500+", label: "Products Sold" },
                { value: "24/7", label: "Support" },
                { value: "99.9%", label: "Uptime" },
              ].map(stat => (
                <div key={stat.label} className="text-center">
                  <p className="font-display text-3xl sm:text-4xl font-bold text-gradient-pink">{stat.value}</p>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-[0.25em] mt-1.5">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ═══════ FEATURES ═══════ */}
        <section className="py-20 sm:py-24 px-4 relative">
          <div className="container mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-center max-w-2xl mx-auto mb-14"
            >
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-3">
                Built for <span className="text-gradient-pink">elite gamers</span>
              </h2>
              <p className="text-muted-foreground">Everything you need, nothing you don't.</p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08, duration: 0.5 }}
                  className="glass-card group rounded-2xl p-6 hover:-translate-y-1.5 transition-transform duration-300"
                >
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/30 flex items-center justify-center mb-4 shadow-[0_0_20px_hsl(var(--primary)/0.25)] group-hover:shadow-[0_0_30px_hsl(var(--primary)/0.5)] transition-shadow">
                    <f.icon size={20} className="text-primary" />
                  </div>
                  <h3 className="text-base font-bold tracking-tight mb-1.5">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════ FEATURED PRODUCTS ═══════ */}
        <section className="py-16 sm:py-20 px-4">
          <div className="container mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-10 gap-4">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                  Featured <span className="text-gradient-pink">Products</span>
                </h2>
                <p className="text-muted-foreground text-sm mt-2">Hand-picked gear for the serious gamer.</p>
              </div>
              <Link
                to="/products"
                className="group inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
              >
                View all
                <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </div>

            {featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featuredProducts.map((product, i) => (
                  <ProductCard key={product.id} product={product} index={i} onViewDetails={setSelectedProduct} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 rounded-2xl glass-panel">
                <p className="text-muted-foreground text-sm">Products are loaded from the database.</p>
                <Link to="/products" className="text-primary text-sm mt-2 inline-block hover:underline">
                  Browse all products →
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* ═══════ REVIEWS MARQUEE ═══════ */}
        <ReviewsMarquee />

        {/* ═══════ CTA BANNER ═══════ */}
        <section className="py-16 sm:py-20 px-4">
          <div className="container mx-auto max-w-4xl">
            <div className="relative rounded-3xl overflow-hidden neon-border">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-secondary/60 to-background" />
              <div className="relative p-8 sm:p-12 md:p-16 text-center">
                <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-4">
                  Ready to <span className="text-neon">level up?</span>
                </h2>
                <p className="text-muted-foreground text-sm md:text-base mb-8 max-w-md mx-auto">
                  Join thousands of gamers who trust DEROX STORE for premium gaming products.
                </p>
                <Link
                  to="/products"
                  className="btn-neon inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold tracking-wide hover:scale-[1.03] transition-transform"
                >
                  Start Shopping <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <Footer />

        <ProductDetailModal
          product={selectedProduct}
          open={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      </div>
    </PageTransition>
  );
};

export default Index;
