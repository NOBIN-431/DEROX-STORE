import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Package, Key, ShoppingBag, Plus, Upload, Loader2, Trash2, Eye, EyeOff,
  CheckCircle, Clock, AlertCircle, RefreshCw, FileSpreadsheet, Send, XCircle, CreditCard,
  Mail, ImageIcon, Activity, Tag, MessageSquare, Star, Megaphone, ShieldCheck
} from "lucide-react";
import AdminCoupons from "@/components/AdminCoupons";
import AdminAnnouncements from "@/components/AdminAnnouncements";
import AdminRoles from "@/components/AdminRoles";
import { toast } from "sonner";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

type Tab = "products" | "keys" | "orders" | "coupons" | "reviews" | "announcements" | "roles";

interface DBProduct {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  has_plans?: boolean;
  price_weekly?: number;
  price_monthly?: number;
  price_lifetime?: number;
  cheat_status?: string;
}

interface DBKey {
  id: string;
  product_id: string;
  license_key: string;
  status: string;
  plan_type: string;
  created_at: string;
}

interface DBOrder {
  id: string;
  user_id: string;
  total_amount: number;
  payment_status: string;
  delivery_status: string;
  payment_method?: string;
  payment_number?: string;
  created_at: string;
  items?: { id: string; product_id: string; assigned_key: string | null; quantity: number; pricing_plan?: string }[];
  profile?: { email: string; full_name: string } | null;
}

const PLAN_TYPES = [
  { value: "one_time", label: "One-Time" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "lifetime", label: "Lifetime" },
];

const STATUS_OPTIONS = [
  { value: "working", label: "Working", color: "bg-green-500/10 text-green-400" },
  { value: "offline", label: "Offline", color: "bg-destructive/10 text-destructive" },
  { value: "maintenance", label: "Maintenance", color: "bg-yellow-500/10 text-yellow-400" },
];

const Admin = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>("products");

  // Products state
  const [products, setProducts] = useState<DBProduct[]>([]);
  const [newProduct, setNewProduct] = useState({
    name: "", price: "", category: "fivem", description: "", image_url: "",
    has_plans: false, price_weekly: "", price_monthly: "", price_lifetime: "",
  });
  const [addingProduct, setAddingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const newImageInputRef = useRef<HTMLInputElement>(null);

  // Keys state
  const [keys, setKeys] = useState<DBKey[]>([]);
  const [bulkKeys, setBulkKeys] = useState("");
  const [bulkProductId, setBulkProductId] = useState("");
  const [bulkPlanType, setBulkPlanType] = useState("one_time");
  const [uploadingKeys, setUploadingKeys] = useState(false);
  const [keyFilterProduct, setKeyFilterProduct] = useState("");
  const [keyFilterPlan, setKeyFilterPlan] = useState("");

  // Orders state
  const [orders, setOrders] = useState<DBOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [manualKeyInputs, setManualKeyInputs] = useState<Record<string, string>>({});

  // Sheets sync
  const [syncing, setSyncing] = useState(false);

  // Reviews state
  const [adminReviews, setAdminReviews] = useState<{ id: string; user_name: string; rating: number; message: string; is_approved: boolean; created_at: string }[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) { navigate("/auth"); return; }
    if (user) checkAdmin();
  }, [user, authLoading]);

  const checkAdmin = async () => {
    const { data } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" });
    if (!data) { toast.error("Access denied. Admin only."); navigate("/dashboard"); return; }
    setIsAdmin(true);
    setChecking(false);
    fetchProducts();
  };

  const fetchProducts = async () => {
    const { data } = await supabase.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false });
    if (data) setProducts(data as DBProduct[]);
  };

  const fetchKeys = async () => {
    const { data } = await supabase.from("product_keys").select("*").order("created_at", { ascending: false });
    if (data) setKeys(data as DBKey[]);
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    const { data: ordersData } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (!ordersData) { setLoadingOrders(false); return; }

    const enriched: DBOrder[] = [];
    for (const order of ordersData) {
      const { data: items } = await supabase
        .from("order_items")
        .select("id, product_id, assigned_key, quantity, pricing_plan")
        .eq("order_id", order.id);
      const { data: profile } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("user_id", order.user_id)
        .single();
      enriched.push({ ...order, items: items || [], profile });
    }
    setOrders(enriched);
    setLoadingOrders(false);
  };

  const fetchReviews = async () => {
    setLoadingReviews(true);
    const { data } = await supabase.from("reviews").select("*").order("created_at", { ascending: false });
    if (data) setAdminReviews(data as any[]);
    setLoadingReviews(false);
  };

  const toggleReviewApproval = async (id: string, current: boolean) => {
    await supabase.from("reviews").update({ is_approved: !current }).eq("id", id);
    toast.success(current ? "Review hidden" : "Review approved");
    fetchReviews();
  };

  const deleteReview = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    await supabase.from("reviews").delete().eq("id", id);
    toast.success("Review deleted");
    fetchReviews();
  };

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === "products") fetchProducts();
    if (tab === "keys") fetchKeys();
    if (tab === "orders") fetchOrders();
    if (tab === "reviews") fetchReviews();
  }, [tab, isAdmin]);

  // Image upload handler
  const uploadProductImage = async (file: File, productId?: string) => {
    const ext = file.name.split(".").pop();
    const fileName = `${productId || "new"}-${Date.now()}.${ext}`;
    setUploadingImage(productId || "new");

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(fileName, file, { upsert: true });

    if (uploadError) {
      toast.error("Image upload failed: " + uploadError.message);
      setUploadingImage(null);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from("product-images")
      .getPublicUrl(fileName);

    setUploadingImage(null);
    return urlData.publicUrl;
  };

  const handleImageUploadForProduct = async (productId: string, file: File) => {
    const url = await uploadProductImage(file, productId);
    if (url) {
      await supabase.from("products").update({ image_url: url }).eq("id", productId);
      toast.success("Image updated!");
      fetchProducts();
    }
  };

  const handleNewProductImageUpload = async (file: File) => {
    const url = await uploadProductImage(file);
    if (url) {
      setNewProduct(p => ({ ...p, image_url: url }));
      toast.success("Image uploaded!");
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price) { toast.error("Name and price are required"); return; }
    setAddingProduct(true);
    const insertData: any = {
      name: newProduct.name.toUpperCase(),
      price: parseFloat(newProduct.price),
      category: newProduct.category,
      description: newProduct.description || null,
      image_url: newProduct.image_url || null,
      is_active: true,
      has_plans: newProduct.has_plans,
      cheat_status: "working",
    };
    if (newProduct.has_plans) {
      insertData.price_weekly = parseFloat(newProduct.price_weekly) || 0;
      insertData.price_monthly = parseFloat(newProduct.price_monthly) || 0;
      insertData.price_lifetime = parseFloat(newProduct.price_lifetime) || 0;
    }
    const { error } = await supabase.from("products").insert(insertData);
    if (error) toast.error(error.message);
    else {
      toast.success("Product added!");
      setNewProduct({ name: "", price: "", category: "fivem", description: "", image_url: "", has_plans: false, price_weekly: "", price_monthly: "", price_lifetime: "" });
      fetchProducts();
    }
    setAddingProduct(false);
  };

  const toggleProductActive = async (id: string, current: boolean) => {
    await supabase.from("products").update({ is_active: !current }).eq("id", id);
    fetchProducts();
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Product deleted"); fetchProducts(); }
  };

  const updateProductStatus = async (id: string, status: string) => {
    await supabase.from("products").update({ cheat_status: status } as any).eq("id", id);
    toast.success("Status updated");
    fetchProducts();
  };

  const handleBulkUpload = async () => {
    if (!bulkProductId || !bulkKeys.trim()) { toast.error("Select a product and enter keys"); return; }
    setUploadingKeys(true);
    const keyLines = bulkKeys.split("\n").map(k => k.trim()).filter(Boolean);
    const inserts = keyLines.map(k => ({
      product_id: bulkProductId,
      license_key: k,
      status: "available",
      plan_type: bulkPlanType,
    }));
    const { error } = await supabase.from("product_keys").insert(inserts as any);
    if (error) toast.error(error.message);
    else { toast.success(`${keyLines.length} ${bulkPlanType} keys uploaded!`); setBulkKeys(""); fetchKeys(); }
    setUploadingKeys(false);
  };

  const deleteKey = async (id: string) => {
    await supabase.from("product_keys").delete().eq("id", id);
    fetchKeys();
  };

  const updateOrderStatus = async (orderId: string, field: "payment_status" | "delivery_status", value: string) => {
    const { error } = await supabase.from("orders").update({ [field]: value }).eq("id", orderId);
    if (error) toast.error(error.message);
    else { toast.success(`Order ${field.replace("_", " ")} updated`); fetchOrders(); }
  };

  const deleteOrder = async (orderId: string) => {
    if (!confirm("Delete this order?")) return;
    await supabase.from("order_items").delete().eq("order_id", orderId);
    const { error } = await supabase.from("orders").delete().eq("id", orderId);
    if (error) toast.error(error.message);
    else { toast.success("Order deleted"); fetchOrders(); }
  };

  const assignKeysToOrder = async (orderId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("assign-keys", { body: { order_id: orderId } });
      if (error) throw error;
      toast.success(data?.all_delivered ? "All keys assigned & delivered!" : "Keys assigned (some may be pending)");
      fetchOrders();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to assign keys");
    }
  };

  const getCustomerEmail = (order: DBOrder) => {
    const match = order.payment_number?.match(/Email:\s*(\S+)/);
    return match?.[1] || order.profile?.email || "";
  };

  const sendManualKey = async (order: DBOrder, itemId: string) => {
    const key = manualKeyInputs[itemId]?.trim();
    if (!key) { toast.error("Enter a key to send"); return; }

    const item = order.items?.find(i => i.id === itemId);
    const productName = item ? getProductName(item.product_id) : "Product";
    const customerEmail = getCustomerEmail(order);

    try {
      const { data, error } = await supabase.functions.invoke("send-key", {
        body: {
          order_id: order.id,
          item_id: itemId,
          key,
          customer_email: customerEmail,
          customer_name: order.profile?.full_name || "Customer",
          product_name: productName,
        },
      });
      if (error) throw error;
      setManualKeyInputs(prev => ({ ...prev, [itemId]: "" }));
      toast.success(`Key sent! ${customerEmail ? `Email prepared for ${customerEmail}` : "No email on file."}`);
      fetchOrders();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send key");
    }
  };

  const verifyAndDeliver = async (order: DBOrder) => {
    await supabase.from("orders").update({ payment_status: "paid" }).eq("id", order.id);
    await assignKeysToOrder(order.id);
  };

  const handleSheetsSync = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("sync-sheets", {});
      if (error) throw error;
      toast.success(data?.message || "Sync complete!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Sync failed");
    }
    setSyncing(false);
  };

  if (authLoading || checking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (!isAdmin) return null;

  const getProductName = (productId: string) =>
    products.find(p => p.id === productId)?.name || productId.slice(0, 8);

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "products", label: "Products", icon: Package },
    { id: "keys", label: "Keys", icon: Key },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "coupons", label: "Coupons", icon: Tag },
    { id: "reviews", label: "Reviews", icon: MessageSquare },
    { id: "announcements", label: "Announcements", icon: Megaphone },
    { id: "roles", label: "Admin Roles", icon: ShieldCheck },
  ];

  const pendingOrders = orders.filter(o => o.payment_status === "pending");

  // Filtered keys
  const filteredKeys = keys.filter(k => {
    if (keyFilterProduct && k.product_id !== keyFilterProduct) return false;
    if (keyFilterPlan && k.plan_type !== keyFilterPlan) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
            <h1 className="font-display text-4xl font-bold">
              Admin <span className="text-gradient-pink">Panel</span>
            </h1>
            <p className="text-muted-foreground text-sm mt-1">Manage products, keys, and orders</p>
          </motion.div>

          {/* Pending orders alert */}
          {pendingOrders.length > 0 && (
            <div className="mb-6 rounded-xl bg-yellow-500/10 border border-yellow-500/20 p-4 flex items-center gap-3">
              <AlertCircle size={18} className="text-yellow-400 shrink-0" />
              <span className="text-sm text-yellow-400">
                <strong>{pendingOrders.length}</strong> order(s) awaiting payment verification
              </span>
              <button onClick={() => setTab("orders")} className="ml-auto text-xs px-3 py-1.5 rounded-lg bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 transition-colors">
                View Orders
              </button>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  tab === t.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground border border-border"
                }`}
              >
                <t.icon size={16} /> {t.label}
                {t.id === "orders" && pendingOrders.length > 0 && (
                  <span className="ml-1 h-5 w-5 rounded-full bg-yellow-500 text-yellow-950 text-[10px] flex items-center justify-center font-bold">
                    {pendingOrders.length}
                  </span>
                )}
              </button>
            ))}
            <button
              onClick={handleSheetsSync}
              disabled={syncing}
              className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-secondary text-muted-foreground hover:text-foreground border border-border transition-all disabled:opacity-50"
            >
              {syncing ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
              Sync to Sheets
            </button>
          </div>

          {/* ===================== PRODUCTS TAB ===================== */}
          {tab === "products" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              {/* Add new product */}
              <div className="rounded-xl bg-secondary border border-border p-6">
                <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                  <Plus size={18} className="text-primary" /> Add New Product
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Product Name</Label>
                    <Input value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} placeholder="e.g. VIP ACCESS" className="bg-background border-border" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Base Price (৳ BDT)</Label>
                    <Input type="number" value={newProduct.price} onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))} placeholder="500" className="bg-background border-border" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Category</Label>
                    <select value={newProduct.category} onChange={e => setNewProduct(p => ({ ...p, category: e.target.value }))} className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm">
                      <option value="fivem">FiveM</option>
                      <option value="roblox">Roblox</option>
                      <option value="minecraft">Minecraft</option>
                      <option value="gtav">GTA V</option>
                      <option value="premium">Premium</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    <Textarea value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} placeholder="Full description... (line breaks supported)" rows={5} className="bg-background border-border resize-y min-h-[120px]" />
                  </div>

                  {/* Image upload for new product */}
                  <div className="md:col-span-2">
                    <Label className="text-xs text-muted-foreground">Product Image</Label>
                    <div className="flex items-center gap-3 mt-1">
                      {newProduct.image_url && (
                        <img src={newProduct.image_url} alt="Preview" className="h-16 w-16 rounded-lg object-cover border border-border" />
                      )}
                      <input
                        ref={newImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleNewProductImageUpload(file);
                        }}
                      />
                      <button
                        onClick={() => newImageInputRef.current?.click()}
                        disabled={uploadingImage === "new"}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-background border border-border text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                      >
                        {uploadingImage === "new" ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />}
                        {newProduct.image_url ? "Change Image" : "Upload Image"}
                      </button>
                      <span className="text-xs text-muted-foreground">or</span>
                      <Input
                        value={newProduct.image_url}
                        onChange={e => setNewProduct(p => ({ ...p, image_url: e.target.value }))}
                        placeholder="Paste image URL..."
                        className="bg-background border-border flex-1"
                      />
                    </div>
                  </div>

                  {/* Flexible Pricing Toggle */}
                  <div className="md:col-span-2 space-y-4">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="has-plans"
                        checked={newProduct.has_plans}
                        onCheckedChange={(checked) => setNewProduct(p => ({ ...p, has_plans: checked === true }))}
                      />
                      <Label htmlFor="has-plans" className="text-sm cursor-pointer flex items-center gap-1">
                        <span className="text-primary text-sm font-bold">৳</span>
                        Enable flexible pricing (Weekly / Monthly / Lifetime)
                      </Label>
                    </div>

                    {newProduct.has_plans && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pl-6 border-l-2 border-primary/20">
                         <div>
                           <Label className="text-xs text-muted-foreground">Weekly Price (৳ BDT)</Label>
                           <Input type="number" value={newProduct.price_weekly} onChange={e => setNewProduct(p => ({ ...p, price_weekly: e.target.value }))} placeholder="200" className="bg-background border-border" />
                         </div>
                         <div>
                           <Label className="text-xs text-muted-foreground">Monthly Price (৳ BDT)</Label>
                           <Input type="number" value={newProduct.price_monthly} onChange={e => setNewProduct(p => ({ ...p, price_monthly: e.target.value }))} placeholder="600" className="bg-background border-border" />
                         </div>
                         <div>
                           <Label className="text-xs text-muted-foreground">Lifetime Price (৳ BDT)</Label>
                           <Input type="number" value={newProduct.price_lifetime} onChange={e => setNewProduct(p => ({ ...p, price_lifetime: e.target.value }))} placeholder="2000" className="bg-background border-border" />
                         </div>
                      </div>
                    )}
                  </div>
                </div>
                <button onClick={handleAddProduct} disabled={addingProduct} className="mt-4 flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all disabled:opacity-50">
                  {addingProduct ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  Add Product
                </button>
              </div>

              {/* Hidden file input for product image updates */}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                data-product-id=""
              />

              {/* Products table */}
              <div className="rounded-xl bg-secondary border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <span className="text-sm text-muted-foreground">{products.length} active products</span>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Image</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Plans</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Cheat Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map(p => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="relative group">
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded-lg object-cover border border-border" />
                            ) : (
                              <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center border border-border">
                                <ImageIcon size={14} className="text-muted-foreground" />
                              </div>
                            )}
                            <button
                              onClick={() => {
                                const input = document.createElement("input");
                                input.type = "file";
                                input.accept = "image/*";
                                input.onchange = (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (file) handleImageUploadForProduct(p.id, file);
                                };
                                input.click();
                              }}
                              disabled={uploadingImage === p.id}
                              className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              {uploadingImage === p.id ? (
                                <Loader2 size={12} className="animate-spin text-white" />
                              ) : (
                                <ImageIcon size={12} className="text-white" />
                              )}
                            </button>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="text-primary font-semibold">৳{p.price}</TableCell>
                        <TableCell>
                          {p.has_plans ? (
                            <div className="text-[10px] space-y-0.5">
                              <div>W: ৳{p.price_weekly}</div>
                              <div>M: ৳{p.price_monthly}</div>
                              <div>L: ৳{p.price_lifetime}</div>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell><span className="text-xs px-2 py-1 rounded-full bg-muted">{p.category}</span></TableCell>
                        <TableCell>
                          <select
                            value={p.cheat_status || "working"}
                            onChange={(e) => updateProductStatus(p.id, e.target.value)}
                            className={`text-xs px-2 py-1 rounded-lg border border-border bg-background cursor-pointer ${
                              p.cheat_status === "working" ? "text-green-400" :
                              p.cheat_status === "offline" ? "text-destructive" :
                              "text-yellow-400"
                            }`}
                          >
                            {STATUS_OPTIONS.map(s => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => toggleProductActive(p.id, p.is_active)} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" title={p.is_active ? "Hide" : "Show"}>
                              {p.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                            <button onClick={() => deleteProduct(p.id)} className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {products.length === 0 && (
                      <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No products yet</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </motion.div>
          )}

          {/* ===================== KEYS TAB ===================== */}
          {tab === "keys" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              {/* Bulk upload with plan type selection */}
              <div className="rounded-xl bg-secondary border border-border p-6">
                <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                  <Upload size={18} className="text-primary" /> Upload Keys by Plan Type
                </h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Select Product</Label>
                      <select value={bulkProductId} onChange={e => setBulkProductId(e.target.value)} className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm">
                        <option value="">-- Select Product --</option>
                        {products.filter(p => p.is_active).map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Plan Type</Label>
                      <select value={bulkPlanType} onChange={e => setBulkPlanType(e.target.value)} className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm">
                        {PLAN_TYPES.map(pt => (<option key={pt.value} value={pt.value}>{pt.label}</option>))}
                      </select>
                    </div>
                  </div>

                  {/* Visual plan type indicator */}
                  <div className="flex gap-2">
                    {PLAN_TYPES.map(pt => (
                      <button
                        key={pt.value}
                        onClick={() => setBulkPlanType(pt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          bulkPlanType === pt.value
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>

                  <div>
                    <Label className="text-xs text-muted-foreground">Keys (one per line)</Label>
                    <textarea value={bulkKeys} onChange={e => setBulkKeys(e.target.value)} rows={6} placeholder={"KEY1-XXXX-XXXX\nKEY2-XXXX-XXXX"} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono resize-y" />
                  </div>
                  <button onClick={handleBulkUpload} disabled={uploadingKeys} className="flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all disabled:opacity-50">
                    {uploadingKeys ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                    Upload {bulkPlanType !== "one_time" ? bulkPlanType.charAt(0).toUpperCase() + bulkPlanType.slice(1) : ""} Keys
                  </button>
                </div>
              </div>

              {/* Keys list with filters */}
              <div className="rounded-xl bg-secondary border border-border overflow-hidden">
                <div className="p-4 border-b border-border flex flex-wrap items-center gap-3">
                  <span className="text-sm text-muted-foreground">{filteredKeys.filter(k => k.status === "available").length} available / {filteredKeys.length} shown</span>
                  <div className="ml-auto flex items-center gap-2">
                    <select value={keyFilterProduct} onChange={e => setKeyFilterProduct(e.target.value)} className="h-8 rounded-md border border-border bg-background px-2 text-xs">
                      <option value="">All Products</option>
                      {products.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                    </select>
                    <select value={keyFilterPlan} onChange={e => setKeyFilterPlan(e.target.value)} className="h-8 rounded-md border border-border bg-background px-2 text-xs">
                      <option value="">All Plans</option>
                      {PLAN_TYPES.map(pt => (<option key={pt.value} value={pt.value}>{pt.label}</option>))}
                    </select>
                    <button onClick={fetchKeys} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground"><RefreshCw size={14} /></button>
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Plan Type</TableHead>
                      <TableHead>Key</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredKeys.slice(0, 100).map(k => (
                      <TableRow key={k.id}>
                        <TableCell className="text-sm">{getProductName(k.product_id)}</TableCell>
                        <TableCell>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            k.plan_type === "weekly" ? "bg-blue-500/10 text-blue-400" :
                            k.plan_type === "monthly" ? "bg-purple-500/10 text-purple-400" :
                            k.plan_type === "lifetime" ? "bg-amber-500/10 text-amber-400" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {k.plan_type || "one_time"}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{k.license_key}</TableCell>
                        <TableCell>
                          <span className={`text-xs px-2 py-1 rounded-full ${k.status === "available" ? "bg-green-500/10 text-green-400" : "bg-yellow-500/10 text-yellow-400"}`}>{k.status}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          {k.status === "available" && (
                            <button onClick={() => deleteKey(k.id)} className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredKeys.length === 0 && (<TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No keys found</TableCell></TableRow>)}
                  </TableBody>
                </Table>
              </div>
            </motion.div>
          )}

          {/* ===================== ORDERS TAB ===================== */}
          {tab === "orders" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-sm text-muted-foreground">
                  {orders.filter(o => o.payment_status === "paid").length} paid / {orders.filter(o => o.payment_status === "pending").length} pending / {orders.filter(o => o.payment_status === "declined").length} declined / {orders.length} total
                </span>
                <button onClick={fetchOrders} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  <RefreshCw size={12} /> Refresh
                </button>
              </div>

              {loadingOrders ? (
                <div className="text-center py-20"><Loader2 className="animate-spin text-primary mx-auto" size={32} /></div>
              ) : (
                <div className="space-y-4">
                  {orders.map(o => (
                    <div key={o.id} className="rounded-xl bg-secondary border border-border p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                        <div>
                          <p className="font-mono text-xs text-muted-foreground mb-1">Order #{o.id.slice(0, 8)}</p>
                          <p className="text-sm font-medium">{o.profile?.full_name || "Unknown"}</p>
                          <p className="text-xs text-muted-foreground">{o.profile?.email || "—"}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-primary font-semibold text-lg">৳{Number(o.total_amount).toFixed(0)}</p>
                          <p className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>

                      {/* Payment info */}
                      {(o.payment_method || o.payment_number) && (
                        <div className="mb-4 rounded-lg bg-background border border-border p-3 space-y-1">
                          <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <CreditCard size={12} className="text-primary" /> Payment Details
                          </p>
                          {o.payment_method && (
                            <p className="text-xs text-muted-foreground">
                              Method: <span className="text-foreground font-medium capitalize">{o.payment_method}</span>
                            </p>
                          )}
                          {o.payment_number && (
                            <p className="text-xs text-muted-foreground">
                              Number: <span className="text-foreground font-mono font-medium">{o.payment_number}</span>
                            </p>
                          )}
                        </div>
                      )}

                      {/* Order items with manual key input */}
                      {o.items && o.items.length > 0 && (
                        <div className="mb-4 space-y-2">
                          {o.items.map(item => (
                            <div key={item.id} className="bg-background rounded-lg px-3 py-2 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-1.5">
                                  {getProductName(item.product_id)} × {item.quantity}
                                  {item.pricing_plan && item.pricing_plan !== "one_time" && (
                                    <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary capitalize text-[10px]">{item.pricing_plan}</span>
                                  )}
                                </span>
                                <span className={`font-mono ${item.assigned_key ? "text-green-400" : "text-yellow-400"}`}>
                                  {item.assigned_key || "No key"}
                                </span>
                              </div>
                              {!item.assigned_key && (
                                <div className="flex items-center gap-2">
                                  <Input
                                    value={manualKeyInputs[item.id] || ""}
                                    onChange={(e) => setManualKeyInputs(prev => ({ ...prev, [item.id]: e.target.value }))}
                                    placeholder="Enter key manually..."
                                    className="h-7 text-xs bg-secondary border-border font-mono"
                                  />
                                  <button
                                    onClick={() => sendManualKey(o, item.id)}
                                    className="shrink-0 flex items-center gap-1 text-[10px] px-2 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                                  >
                                    <Send size={10} /> Send Key
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Status controls */}
                      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Payment:</span>
                          <select
                            value={o.payment_status}
                            onChange={e => updateOrderStatus(o.id, "payment_status", e.target.value)}
                            className={`text-xs px-2 py-1 rounded-lg border border-border bg-background ${
                              o.payment_status === "paid" ? "text-green-400" : o.payment_status === "failed" ? "text-destructive" : "text-yellow-400"
                            }`}
                          >
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="declined">Declined</option>
                            <option value="failed">Failed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Delivery:</span>
                          <select
                            value={o.delivery_status}
                            onChange={e => updateOrderStatus(o.id, "delivery_status", e.target.value)}
                            className={`text-xs px-2 py-1 rounded-lg border border-border bg-background ${
                              o.delivery_status === "delivered" ? "text-green-400" : "text-yellow-400"
                            }`}
                          >
                            <option value="pending">Pending</option>
                            <option value="delivered">Delivered</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2 ml-auto">
                          {o.payment_status === "pending" && (
                            <>
                              <button
                                onClick={() => verifyAndDeliver(o)}
                                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors font-semibold"
                                title="Approve payment"
                              >
                                <CheckCircle size={12} /> Approve
                              </button>
                              <button
                                onClick={() => updateOrderStatus(o.id, "payment_status", "declined")}
                                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors font-semibold"
                                title="Decline payment"
                              >
                                <XCircle size={12} /> Decline
                              </button>
                            </>
                          )}
                          {o.payment_status === "paid" && o.delivery_status !== "delivered" && (
                            <button
                              onClick={() => assignKeysToOrder(o.id)}
                              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                              title="Auto-assign available keys"
                            >
                              <Send size={12} /> Auto-Assign
                            </button>
                          )}
                          <button
                            onClick={() => deleteOrder(o.id)}
                            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <div className="text-center py-20 text-muted-foreground">No orders yet</div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* ===================== COUPONS TAB ===================== */}
          {tab === "coupons" && <AdminCoupons />}

          {/* ===================== ANNOUNCEMENTS TAB ===================== */}
          {tab === "announcements" && <AdminAnnouncements />}

          {/* ===================== ROLES TAB ===================== */}
          {tab === "roles" && <AdminRoles />}

          {/* ===================== REVIEWS TAB ===================== */}
          {tab === "reviews" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {adminReviews.filter(r => r.is_approved).length} approved / {adminReviews.length} total
                </span>
                <button onClick={fetchReviews} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                  <RefreshCw size={12} /> Refresh
                </button>
              </div>
              {loadingReviews ? (
                <div className="text-center py-20"><Loader2 className="animate-spin text-primary mx-auto" size={32} /></div>
              ) : (
                <div className="space-y-3">
                  {adminReviews.map(r => (
                    <div key={r.id} className={`rounded-xl border p-4 ${r.is_approved ? "bg-secondary border-border" : "bg-destructive/5 border-destructive/20"}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium">{r.user_name}</p>
                            <div className="flex items-center gap-0.5">
                              {[1,2,3,4,5].map(i => (
                                <Star key={i} size={12} className={i <= r.rating ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground/30"} />
                              ))}
                            </div>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${r.is_approved ? "bg-green-500/10 text-green-400" : "bg-destructive/10 text-destructive"}`}>
                              {r.is_approved ? "Visible" : "Hidden"}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">{r.message}</p>
                          <p className="text-[10px] text-muted-foreground/60 mt-1">{new Date(r.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => toggleReviewApproval(r.id, r.is_approved)}
                            className={`p-1.5 rounded-md transition-colors ${r.is_approved ? "hover:bg-yellow-500/10 text-muted-foreground hover:text-yellow-400" : "hover:bg-green-500/10 text-muted-foreground hover:text-green-400"}`}
                            title={r.is_approved ? "Hide review" : "Approve review"}
                          >
                            {r.is_approved ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            onClick={() => deleteReview(r.id)}
                            className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                            title="Delete review"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {adminReviews.length === 0 && (
                    <div className="text-center py-20 text-muted-foreground">No reviews yet</div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Admin;
