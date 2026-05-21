import { useState } from "react";
import { Send, Loader2, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

interface PaymentDetailsFormProps {
  onSubmit: (paymentMethod: string, paymentNumber: string, email: string, transactionId?: string) => Promise<void>;
  loading: boolean;
  disabled: boolean;
}

const PaymentDetailsForm = ({ onSubmit, loading, disabled }: PaymentDetailsFormProps) => {
  const [paymentMethod, setPaymentMethod] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!paymentMethod) newErrors.paymentMethod = "Select a payment method";
    if (!senderNumber.trim() || senderNumber.trim().length < 11) newErrors.senderNumber = "Enter a valid 11-digit number";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) newErrors.email = "Enter a valid email";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    await onSubmit(paymentMethod, senderNumber.trim(), email.trim(), transactionId.trim() || undefined);
  };

  return (
    <div className="space-y-3">
      <h4 className="font-display text-xs font-bold flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider">
        <CheckCircle2 size={13} className="text-primary" /> Payment Details
      </h4>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="paymentMethod" className="text-[11px]">Method *</Label>
          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger id="paymentMethod" className="h-8 text-xs">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bkash">Bkash</SelectItem>
              <SelectItem value="nagad">Nagad</SelectItem>
            </SelectContent>
          </Select>
          {errors.paymentMethod && <p className="text-[10px] text-destructive">{errors.paymentMethod}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="senderNumber" className="text-[11px]">Your Number *</Label>
          <Input id="senderNumber" placeholder="01XXXXXXXXX" value={senderNumber} onChange={(e) => setSenderNumber(e.target.value.replace(/[^0-9]/g, "").slice(0, 11))} maxLength={11} className="h-8 text-xs" />
          {errors.senderNumber && <p className="text-[10px] text-destructive">{errors.senderNumber}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="payEmail" className="text-[11px]">Email *</Label>
          <Input id="payEmail" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} className="h-8 text-xs" />
          {errors.email && <p className="text-[10px] text-destructive">{errors.email}</p>}
        </div>
        <div className="space-y-1">
          <Label htmlFor="txnId" className="text-[11px] text-muted-foreground">TXN ID (optional)</Label>
          <Input id="txnId" placeholder="TXN123456" value={transactionId} onChange={(e) => setTransactionId(e.target.value.slice(0, 50))} maxLength={50} className="h-8 text-xs" />
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={loading || disabled}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 font-display text-xs font-bold text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98] glow-pink disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
        {loading ? "Submitting..." : "Submit Payment & Place Order"}
      </button>
    </div>
  );
};

export default PaymentDetailsForm;
