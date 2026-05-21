import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import {
  Package, Key, Clock, CheckCircle, Copy, LogOut, Loader2,
  ShoppingBag, CreditCard, Calendar, Mail, Shield, XCircle,
  Gamepad2, Zap, TrendingUp, Eye, EyeOff, Check, AlertTriangle,
  Camera, Trash2, Gift
} from "lucide-react";
import { toast } from "sonner";
import ReferralPanel from "@/components/ReferralPanel";

interface OrderItem {
  id: string;
  product_name: string;
  product_image: string | null;
  assigned_key: string | null;
  quantity: number;
  pricing_plan: string | null;
}

interface OrderWithItems {
  id: string;
  total_amount: number;
  payment_status: string;
  delivery_status: string;
  payment_method: string | null;
  created_at: string;
  items: OrderItem[];
}

interface UserProfile {
  full_name: string;
  email: string;
  created_at: string;
  avatar_url: string | null;
}

const Dashboard = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"orders" | "keys" | "referral">("orders");
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [copiedKeys, setCopiedKeys] = useState<Set<string>>(new Set());
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, email, created_at, avatar_url")
        .eq("user_id", user.id)
        .single();
      if (profileData) setProfile(profileData);

      const { data: ordersData } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!ordersData) { setLoading(false); return; }

      const ordersWithItems: OrderWithItems[] = [];
      for (const order of ordersData) {
        const { data: itemsData } = await supabase
          .from("order_items")
          .select("id, quantity, assigned_key, product_id, pricing_plan")
          .eq("order_id", order.id);

        const items: OrderItem[] = [];
        for (const item of itemsData || []) {
          const { data: product } = await supabase
            .from("products")
            .select("name, image_url")
            .eq("id", item.product_id)
            .single();
          items.push({
            id: item.id,
            product_name: product?.name || "Unknown",
            product_image: product?.image_url || null,
            assigned_key: item.assigned_key,
            quantity: item.quantity,
            pricing_plan: item.pricing_plan,
          });
        }
        ordersWithItems.push({ ...order, items });
      }
      setOrders(ordersWithItems);
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const toggleKeyVisibility = (itemId: string) => {
    setVisibleKeys(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  };

  const copyKey = (key: string, itemId: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKeys(prev => new Set(prev).add(itemId));
    toast.success("Key copied to clipboard!");
    setTimeout(() => setCopiedKeys(prev => { const n = new Set(prev); n.delete(itemId); return n; }), 2000);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      toast.error("Only JPG, PNG or WEBP images are allowed");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2MB");
      return;
    }

    setUploadingAvatar(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { cacheControl: "3600", upsert: true });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path);
      const publicUrl = pub.publicUrl;

      const { error: dbErr } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("user_id", user.id);
      if (dbErr) throw dbErr;

      setProfile((p) => (p ? { ...p, avatar_url: publicUrl } : p));
      toast.success("Profile picture updated");
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (!user || !profile?.avatar_url) return;
    setUploadingAvatar(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("user_id", user.id);
      if (error) throw error;
      setProfile((p) => (p ? { ...p, avatar_url: null } : p));
      toast.success("Profile picture removed");
    } catch (err: any) {
      toast.error(err.message || "Remove failed");
    } finally {
      setUploadingAvatar(false);
    }
  };


  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  const paidOrders = orders.filter(o => o.payment_status === "paid");
  const incompleteOrders = orders.filter(o => o.payment_status !== "paid");
  const totalOrders = paidOrders.length;
  const totalSpent = paidOrders.reduce((sum, o) => sum + Number(o.total_amount), 0);
  const deliveredKeys = paidOrders.flatMap(o => o.items).filter(i => i.assigned_key).length;
  const pendingOrders = incompleteOrders.length;

  const allKeys = orders
    .filter(o => o.payment_status === "paid")
    .flatMap(o => o.items.filter(i => i.assigned_key).map(i => ({
      ...i,
      order_date: o.created_at,
      order_id: o.id,
      delivery_status: o.delivery_status,
    })));

  const statusBadge = (status: string) => {
    const config: Record<string, { bg: string; icon: typeof CheckCircle }> = {
      paid: { bg: "bg-green-500/10 text-green-400 border-green-500/20", icon: CheckCircle },
      delivered: { bg: "bg-green-500/10 text-green-400 border-green-500/20", icon: CheckCircle },
      pending: { bg: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20", icon: Clock },
      failed: { bg: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
      cancelled: { bg: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
      declined: { bg: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
      expired: { bg: "bg-muted text-muted-foreground border-border", icon: Clock },
    };
    const c = config[status] || config.pending;
    const Icon = c.icon;
    return (
      <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-semibold uppercase tracking-wider ${c.bg}`}>
        <Icon size={10} /> {status}
      </span>
    );
  };

  // Shared key display component
  const KeyDisplay = ({ item }: { item: { id: string; assigned_key: string | null } }) => {
    if (!item.assigned_key) {
      return (
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground italic px-3 py-2 rounded-lg bg-muted/30">
          <Clock size={11} /> Awaiting delivery
        </span>
      );
    }

    const isVisible = visibleKeys.has(item.id);
    const isCopied = copiedKeys.has(item.id);

    return (
      <div className="flex items-center gap-1.5">
        <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-mono transition-all max-w-[200px] ${
          isVisible
            ? "bg-green-500/10 border-green-500/20 text-green-400"
            : "bg-muted/40 border-border text-muted-foreground"
        }`}>
          <span className="truncate">
            {isVisible ? item.assigned_key : "••••••••••••••••"}
          </span>
        </div>
        <button
          onClick={() => toggleKeyVisibility(item.id)}
          className="h-8 w-8 rounded-lg bg-muted/50 flex items-center justify-center hover:bg-muted transition-colors"
          title={isVisible ? "Hide Key" : "Show Key"}
        >
          {isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>
        {isVisible && (
          <button
            onClick={() => copyKey(item.assigned_key!, item.id)}
            className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
              isCopied ? "bg-green-500/20 text-green-400" : "bg-primary/10 text-primary hover:bg-primary/20"
            }`}
            title="Copy Key"
          >
            {isCopied ? <Check size={13} /> : <Copy size={13} />}
          </button>
        )}
      </div>
    );
  };

  return (
    <PageTransition>
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-5xl">

          {/* ═══════ PROFILE HEADER ═══════ */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative rounded-2xl overflow-hidden mb-8"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary to-background" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.15),transparent_60%)]" />

            <div className="relative p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                {/* Avatar */}
                <div className="relative group">
                  <label
                    htmlFor="avatar-upload"
                    className="block h-20 w-20 rounded-2xl overflow-hidden cursor-pointer ring-2 ring-primary/40 shadow-lg glow-pink-sm transition-transform hover:scale-105"
                    title="Click to change photo"
                  >
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-display text-2xl font-bold">
                        {(profile?.full_name?.[0] || user.email?.[0] || "U").toUpperCase()}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-foreground">
                      {uploadingAvatar ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <>
                          <Camera size={18} />
                          <span className="text-[9px] font-semibold uppercase tracking-wider mt-0.5">Change</span>
                        </>
                      )}
                    </div>
                  </label>
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                  />
                  {profile?.avatar_url && !uploadingAvatar && (
                    <button
                      onClick={handleAvatarRemove}
                      className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                      title="Remove photo"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-green-500 border-2 border-background" />
                </div>

                {/* User Info */}
                <div className="flex-1 min-w-0">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    {profile?.full_name || "Gamer"}
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Mail size={12} /> {user.email}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar size={12} /> Joined {profile?.created_at ? new Date(profile.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "—"}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-primary/80">
                      <Shield size={12} /> Member
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2 rounded-xl bg-secondary/80 border border-border px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
                >
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            </div>
          </motion.div>

          {/* Referral panel moved into the Referral tab */}


          {/* ═══════ STATS CARDS ═══════ */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
            {[
              { label: "Total Orders", value: totalOrders, icon: ShoppingBag, color: "text-primary" },
              { label: "Total Spent", value: formatPrice(totalSpent), icon: TrendingUp, color: "text-green-400" },
              { label: "Keys Delivered", value: deliveredKeys, icon: Key, color: "text-accent" },
              { label: "Pending", value: pendingOrders, icon: Clock, color: "text-yellow-400" },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className="rounded-xl bg-secondary/60 border border-border p-4 hover:border-primary/20 transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <stat.icon size={18} className={`${stat.color} opacity-70 group-hover:opacity-100 transition-opacity`} />
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{stat.label}</span>
                </div>
                <p className="font-display text-2xl font-bold">{stat.value}</p>
              </motion.div>
            ))}
          </div>

          {/* ═══════ TAB NAVIGATION ═══════ */}
          <div className="flex gap-2 mb-6">
            {[
              { id: "orders" as const, label: "Orders", icon: Package, count: totalOrders },
              { id: "keys" as const, label: "My Keys", icon: Key, count: allKeys.length },
              { id: "referral" as const, label: "Referral", icon: Gift, count: 0 },
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === t.id
                    ? "bg-primary text-primary-foreground glow-pink-sm"
                    : "bg-secondary text-muted-foreground hover:text-foreground border border-border"
                }`}
              >
                <t.icon size={15} />
                {t.label}
                {t.count > 0 && (
                  <span className={`ml-1 h-5 min-w-5 px-1 rounded-full text-[10px] flex items-center justify-center font-bold ${
                    activeTab === t.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* ═══════ CONTENT ═══════ */}
          {loading ? (
            <div className="text-center py-20">
              <Loader2 className="animate-spin text-primary mx-auto" size={32} />
              <p className="text-muted-foreground mt-3 text-sm">Loading your data...</p>
            </div>
          ) : (
            <>
              {/* ─── ORDERS TAB ─── */}
              {activeTab === "orders" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  {orders.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl bg-secondary/30 border border-border">
                      <Gamepad2 size={56} className="mx-auto text-muted-foreground/20 mb-4" />
                      <p className="text-muted-foreground mb-1">No orders yet</p>
                      <p className="text-xs text-muted-foreground/60 mb-5">Start shopping to see your orders here</p>
                      <Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all glow-pink-sm">
                        <Zap size={14} /> Browse Products
                      </Link>
                    </div>
                  ) : (
                    <>
                      {/* Incomplete/abandoned orders notice */}
                      {incompleteOrders.filter(o => o.payment_status === "pending").length > 0 && (
                        <div className="rounded-xl bg-yellow-500/5 border border-yellow-500/20 p-4 mb-2">
                          <p className="text-xs text-yellow-400 font-semibold mb-2 flex items-center gap-1.5">
                            <Clock size={12} /> {incompleteOrders.filter(o => o.payment_status === "pending").length} Pending Order(s)
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            These orders are awaiting payment verification by the admin.
                          </p>
                        </div>
                      )}
                      {/* Paid orders first */}
                      {paidOrders.map((order, i) => (
                        <motion.div
                          key={order.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.04 }}
                          className="rounded-xl bg-secondary/50 border border-border overflow-hidden hover:border-primary/15 transition-colors"
                        >
                          {/* Order Header */}
                          <div className="px-5 py-4 border-b border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                                <Package size={16} className="text-primary" />
                              </div>
                              <div>
                                <p className="font-display text-sm font-semibold">Order #{order.id.slice(0, 8)}</p>
                                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                                  <Calendar size={10} />
                                  {new Date(order.created_at).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                                  {order.payment_method && (
                                    <>
                                      <span className="text-border">•</span>
                                      <CreditCard size={10} />
                                      <span className="capitalize">{order.payment_method}</span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              {statusBadge(order.payment_status)}
                              {statusBadge(order.delivery_status)}
                              <span className="font-display text-base font-bold text-primary ml-1">
                                {formatPrice(Number(order.total_amount))}
                              </span>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="divide-y divide-border/30">
                            {order.items.map((item) => (
                              <div key={item.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                  {item.product_image ? (
                                    <img src={item.product_image} alt={item.product_name} loading="lazy" decoding="async" className="h-14 w-14 rounded-xl object-cover border border-border flex-shrink-0" />
                                  ) : (
                                    <div className="h-14 w-14 rounded-xl bg-muted flex items-center justify-center border border-border flex-shrink-0">
                                      <Package size={18} className="text-muted-foreground" />
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold truncate">{item.product_name}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                      {item.quantity > 1 && <span className="text-[10px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">×{item.quantity}</span>}
                                      {item.pricing_plan && item.pricing_plan !== "one_time" && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary capitalize font-medium">{item.pricing_plan}</span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <KeyDisplay item={item} />
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                      {/* Incomplete orders - shown dimmed */}
                      {incompleteOrders.map((order, i) => (
                        <motion.div
                          key={order.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: (paidOrders.length + i) * 0.04 }}
                          className={`rounded-xl border overflow-hidden ${
                            order.payment_status === "declined"
                              ? "bg-destructive/5 border-destructive/20"
                              : "bg-secondary/30 border-yellow-500/10 opacity-70"
                          }`}
                        >
                          <div className="px-5 py-4 border-b border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                order.payment_status === "declined" ? "bg-destructive/10" : "bg-yellow-500/10"
                              }`}>
                                {order.payment_status === "declined"
                                  ? <XCircle size={16} className="text-destructive" />
                                  : <Clock size={16} className="text-yellow-400" />
                                }
                              </div>
                              <div>
                                <p className="font-display text-sm font-semibold">Order #{order.id.slice(0, 8)}</p>
                                <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                                  <Calendar size={10} />
                                  {new Date(order.created_at).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              {statusBadge(order.payment_status)}
                              <span className="font-display text-base font-bold text-muted-foreground">
                                {formatPrice(Number(order.total_amount))}
                              </span>
                            </div>
                          </div>
                          <div className="px-5 py-3">
                            {order.payment_status === "declined" ? (
                              <span className="text-xs text-destructive font-medium">
                                Payment was not received. Your order has been declined.
                              </span>
                            ) : (
                              <span className="text-xs text-yellow-400/80">
                                Your payment is being verified. Please wait for confirmation.
                              </span>
                            )}
                          </div>
                          {/* Show items for pending/declined orders */}
                          <div className="divide-y divide-border/30">
                            {order.items.map((item) => (
                              <div key={item.id} className="px-5 py-3 flex items-center gap-3">
                                {item.product_image ? (
                                  <img src={item.product_image} alt={item.product_name} loading="lazy" decoding="async" className="h-10 w-10 rounded-lg object-cover border border-border flex-shrink-0" />
                                ) : (
                                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center border border-border flex-shrink-0">
                                    <Package size={14} className="text-muted-foreground" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate">{item.product_name}</p>
                                  {item.pricing_plan && item.pricing_plan !== "one_time" && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary capitalize font-medium">{item.pricing_plan}</span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                    </>
                  )}
                </motion.div>
              )}

              {/* ─── KEYS TAB ─── */}
              {activeTab === "keys" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                  {allKeys.length === 0 ? (
                    <div className="text-center py-20 rounded-2xl bg-secondary/30 border border-border">
                      <Key size={56} className="mx-auto text-muted-foreground/20 mb-4" />
                      <p className="text-muted-foreground mb-1">No keys yet</p>
                      <p className="text-xs text-muted-foreground/60">Your product keys will appear here after delivery</p>
                    </div>
                  ) : (
                    allKeys.map((item, i) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl bg-secondary/50 border border-border p-4 hover:border-primary/20 transition-colors group"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {item.product_image ? (
                            <img src={item.product_image} alt={item.product_name} loading="lazy" decoding="async" className="h-12 w-12 rounded-xl object-cover border border-border flex-shrink-0" />
                          ) : (
                            <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center border border-border flex-shrink-0">
                              <Gamepad2 size={16} className="text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{item.product_name}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-2">
                              <span className="flex items-center gap-1"><Calendar size={9} /> {new Date(item.order_date).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}</span>
                              {item.pricing_plan && item.pricing_plan !== "one_time" && (
                                <span className="text-primary/70 capitalize font-medium">• {item.pricing_plan}</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <KeyDisplay item={item} />
                      </motion.div>
                    ))
                  )}
                </motion.div>
              )}

              {/* ─── REFERRAL TAB ─── */}
              {activeTab === "referral" && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <ReferralPanel />
                </motion.div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
    </PageTransition>
  );
};

export default Dashboard;
