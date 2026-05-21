import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, AlertTriangle, Loader2, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

interface ProductStatus {
  id: string;
  name: string;
  cheat_status: string;
  category: string;
  image_url: string | null;
}

const statusConfig: Record<string, { icon: typeof CheckCircle; label: string; color: string; dotColor: string; borderColor: string }> = {
  working: {
    icon: CheckCircle,
    label: "Working",
    color: "text-green-400",
    dotColor: "bg-green-500",
    borderColor: "border-green-500/30 hover:border-green-500/50",
  },
  offline: {
    icon: XCircle,
    label: "Offline",
    color: "text-destructive",
    dotColor: "bg-destructive",
    borderColor: "border-destructive/30 hover:border-destructive/50",
  },
  maintenance: {
    icon: AlertTriangle,
    label: "Maintenance",
    color: "text-yellow-400",
    dotColor: "bg-yellow-500",
    borderColor: "border-yellow-500/30 hover:border-yellow-500/50",
  },
};

const Status = () => {
  const [products, setProducts] = useState<ProductStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatuses = async () => {
      const { data } = await supabase
        .from("products")
        .select("id, name, cheat_status, category, image_url")
        .eq("is_active", true)
        .order("name");
      if (data) setProducts(data as ProductStatus[]);
      setLoading(false);
    };
    fetchStatuses();
  }, []);

  const allWorking = products.length > 0 && products.every(p => p.cheat_status === "working");

  return (
    <PageTransition>
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-10"
          >
            <h1 className="font-display text-4xl font-bold mb-2">
              Product <span className="text-gradient-pink">Status</span>
            </h1>
            <p className="text-muted-foreground">Real-time status of all our products and cheats.</p>
          </motion.div>

          {/* Overall status banner */}
          {!loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className={`mb-8 rounded-xl border p-5 flex items-center gap-4 ${
                allWorking
                  ? "bg-green-500/5 border-green-500/20"
                  : "bg-yellow-500/5 border-yellow-500/20"
              }`}
            >
              <div className={`rounded-full p-2 ${allWorking ? "bg-green-500/10" : "bg-yellow-500/10"}`}>
                <Activity size={20} className={allWorking ? "text-green-400" : "text-yellow-400"} />
              </div>
              <div>
                <p className={`font-display font-semibold text-sm ${allWorking ? "text-green-400" : "text-yellow-400"}`}>
                  {allWorking ? "All Systems Operational" : "Some Products Under Maintenance"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {products.length} products monitored • Last checked: {new Date().toLocaleTimeString()}
                </p>
              </div>
            </motion.div>
          )}

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={32} /></div>
          ) : (
            <div className="flex flex-col gap-3">
              {products.map((product, i) => {
                const config = statusConfig[product.cheat_status] || statusConfig.working;
                const Icon = config.icon;
                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`group rounded-xl border bg-secondary p-4 transition-all duration-300 ${config.borderColor}`}
                  >
                    <div className="flex items-center gap-4">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} loading="lazy" decoding="async" className="h-10 w-10 rounded-lg object-cover border border-border" />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center border border-border">
                          <Activity size={16} className="text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-display text-sm font-semibold text-foreground truncate">
                          {product.name}
                        </h3>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{product.category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${config.dotColor} ${product.cheat_status === "working" ? "animate-pulse" : ""}`} />
                        <div className="flex items-center gap-1.5">
                          <Icon size={14} className={config.color} />
                          <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
              {products.length === 0 && (
                <p className="text-center text-muted-foreground py-16">No products found.</p>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
    </PageTransition>
  );
};

export default Status;
