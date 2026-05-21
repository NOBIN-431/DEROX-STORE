import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tag, X, Loader2, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";

interface CouponInputProps {
  onApply: (code: string, discountPercent: number) => void;
  onRemove: () => void;
  appliedCode: string | null;
  appliedDiscount: number;
}

const CouponInput = ({ onApply, onRemove, appliedCode, appliedDiscount }: CouponInputProps) => {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);

  const handleApply = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) { toast.error("Enter a coupon code"); return; }

    setChecking(true);
    const { data, error } = await supabase
      .from("coupons")
      .select("code, discount_percent, is_active")
      .eq("code", trimmed)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) {
      toast.error("Invalid or expired coupon code");
      setChecking(false);
      return;
    }

    onApply(data.code, Number(data.discount_percent));
    setCode("");
    toast.success(`Coupon applied! ${data.discount_percent}% discount`);
    setChecking(false);
  };

  if (appliedCode) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-green-500/10 border border-green-500/20 px-4 py-3">
        <div className="flex items-center gap-2">
          <CheckCircle size={14} className="text-green-400" />
          <span className="text-sm font-medium text-green-400">
            <span className="font-mono">{appliedCode}</span> — {appliedDiscount}% off
          </span>
        </div>
        <button
          onClick={onRemove}
          className="p-1 rounded-md hover:bg-green-500/20 text-green-400 transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          placeholder="Enter coupon code"
          className="pl-9 bg-background border-border font-mono text-sm"
          onKeyDown={e => e.key === "Enter" && handleApply()}
        />
      </div>
      <button
        onClick={handleApply}
        disabled={checking}
        className="shrink-0 px-4 py-2 rounded-xl bg-muted text-sm font-medium text-foreground hover:bg-muted/80 transition-colors border border-border disabled:opacity-50"
      >
        {checking ? <Loader2 size={14} className="animate-spin" /> : "Apply"}
      </button>
    </div>
  );
};

export default CouponInput;
