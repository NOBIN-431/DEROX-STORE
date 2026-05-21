import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, Tag, ToggleLeft, ToggleRight, RefreshCw, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { motion } from "framer-motion";

interface Coupon {
  id: string;
  code: string;
  discount_percent: number;
  is_active: boolean;
  created_at: string;
}

const PRESET_DISCOUNTS = [5, 10, 15, 20, 25, 50];

const generateCode = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "SYN-";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newDiscount, setNewDiscount] = useState("");

  const fetchCoupons = async () => {
    setLoading(true);
    const { data } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
    if (data) setCoupons(data as Coupon[]);
    setLoading(false);
  };

  useEffect(() => { fetchCoupons(); }, []);

  const handleAdd = async () => {
    const code = newCode.trim().toUpperCase();
    const discount = parseFloat(newDiscount);
    if (!code) { toast.error("Enter a coupon code"); return; }
    if (!discount || discount <= 0 || discount > 100) { toast.error("Enter a valid discount (1-100%)"); return; }
    setAdding(true);
    const { error } = await supabase.from("coupons").insert({ code, discount_percent: discount });
    if (error) toast.error(error.message.includes("duplicate") ? "Coupon code already exists" : error.message);
    else { toast.success(`Coupon "${code}" created!`); setNewCode(""); setNewDiscount(""); fetchCoupons(); }
    setAdding(false);
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("coupons").update({ is_active: !current }).eq("id", id);
    toast.success(`Coupon ${current ? "deactivated" : "activated"}`);
    fetchCoupons();
  };

  const deleteCoupon = async (id: string) => {
    if (!confirm("Delete this coupon?")) return;
    const { error } = await supabase.from("coupons").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Coupon deleted"); fetchCoupons(); }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Copied!");
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {/* Create Coupon */}
      <div className="rounded-xl bg-secondary border border-border p-6">
        <h2 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
          <Plus size={18} className="text-primary" /> Create Coupon
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-muted-foreground">Coupon Code</Label>
            <div className="flex gap-2">
              <Input
                value={newCode}
                onChange={e => setNewCode(e.target.value.toUpperCase())}
                placeholder="e.g. SAVE20"
                className="bg-background border-border font-mono"
              />
              <button
                onClick={() => setNewCode(generateCode())}
                className="shrink-0 px-3 py-2 rounded-lg bg-muted text-xs font-medium text-muted-foreground hover:text-foreground transition-colors border border-border"
              >
                Auto
              </button>
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Discount Percentage</Label>
            <Input
              type="number"
              value={newDiscount}
              onChange={e => setNewDiscount(e.target.value)}
              placeholder="e.g. 20"
              min={1}
              max={100}
              className="bg-background border-border"
            />
          </div>
        </div>

        {/* Quick preset buttons */}
        <div className="flex flex-wrap gap-2 mt-3">
          {PRESET_DISCOUNTS.map(d => (
            <button
              key={d}
              onClick={() => setNewDiscount(String(d))}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                newDiscount === String(d)
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {d}%
            </button>
          ))}
        </div>

        <button
          onClick={handleAdd}
          disabled={adding}
          className="mt-4 flex items-center gap-2 rounded-xl bg-primary px-6 py-2.5 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all disabled:opacity-50"
        >
          {adding ? <Loader2 size={16} className="animate-spin" /> : <Tag size={16} />}
          Create Coupon
        </button>
      </div>

      {/* Coupons List */}
      <div className="rounded-xl bg-secondary border border-border overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            {coupons.filter(c => c.is_active).length} active / {coupons.length} total
          </span>
          <button onClick={fetchCoupons} className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground">
            <RefreshCw size={14} />
          </button>
        </div>
        {loading ? (
          <div className="text-center py-16"><Loader2 className="animate-spin text-primary mx-auto" size={24} /></div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map(c => (
                <TableRow key={c.id}>
                  <TableCell>
                    <button onClick={() => copyCode(c.code)} className="flex items-center gap-1.5 font-mono text-sm font-medium hover:text-primary transition-colors group">
                      {c.code}
                      <Copy size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-bold text-primary">{c.discount_percent}%</span>
                  </TableCell>
                  <TableCell>
                    <span className={`text-xs px-2 py-1 rounded-full ${c.is_active ? "bg-green-500/10 text-green-400" : "bg-muted text-muted-foreground"}`}>
                      {c.is_active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(c.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => toggleActive(c.id, c.is_active)}
                        className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                        title={c.is_active ? "Deactivate" : "Activate"}
                      >
                        {c.is_active ? <ToggleRight size={16} className="text-green-400" /> : <ToggleLeft size={16} />}
                      </button>
                      <button
                        onClick={() => deleteCoupon(c.id)}
                        className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {coupons.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No coupons created yet</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </motion.div>
  );
};

export default AdminCoupons;
