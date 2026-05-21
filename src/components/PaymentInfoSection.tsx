import { useState } from "react";
import { AlertTriangle, Phone, Copy, Check } from "lucide-react";
import { toast } from "sonner";

type PaymentNumber = {
  number: string;
  methods: ("Bkash" | "Nagad")[];
};

const PAYMENT_NUMBERS: PaymentNumber[] = [
  { number: "01759007379", methods: ["Bkash", "Nagad"] },
  { number: "01932675809", methods: ["Bkash"] },
  { number: "01759007379", methods: ["Nagad"] },
];

// De-duplicate display: show each unique number once with all its methods
const DISPLAY_NUMBERS: PaymentNumber[] = (() => {
  const map = new Map<string, Set<"Bkash" | "Nagad">>();
  PAYMENT_NUMBERS.forEach(({ number, methods }) => {
    if (!map.has(number)) map.set(number, new Set());
    methods.forEach((m) => map.get(number)!.add(m));
  });
  return Array.from(map.entries()).map(([number, set]) => ({
    number,
    methods: Array.from(set),
  }));
})();

const methodStyles: Record<"Bkash" | "Nagad", string> = {
  Bkash: "bg-pink-500/15 text-pink-400",
  Nagad: "bg-orange-500/15 text-orange-400",
};

const PaymentInfoSection = () => {
  const [copied, setCopied] = useState<string | null>(null);

  const copyNumber = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopied(num);
    toast.success("Number copied!");
    setTimeout(() => setCopied((c) => (c === num ? null : c)), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Payment Numbers */}
      <div className="relative rounded-xl bg-primary/5 border border-primary/30 p-4 space-y-3 glow-pink-sm">
        <h4 className="font-display text-sm font-bold flex items-center gap-2 text-primary">
          <Phone size={16} /> Send Payment To
        </h4>

        <div className="space-y-2">
          {DISPLAY_NUMBERS.map(({ number, methods }, idx) => {
            const isCopied = copied === `${number}-${idx}`;
            const key = `${number}-${idx}`;
            return (
              <div
                key={key}
                className="group flex items-center justify-between rounded-lg bg-background/80 border border-border hover:border-primary/40 px-4 py-3 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(number);
                    setCopied(key);
                    toast.success("Number copied!");
                    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
                  }}
                  className="flex flex-col items-start text-left flex-1 min-w-0"
                  title="Click to copy"
                >
                  <span className="text-xs text-muted-foreground">
                    {methods.join(" / ")}
                  </span>
                  <span className="font-display font-bold text-foreground tracking-wide select-all">
                    {number}
                  </span>
                </button>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex gap-1.5">
                    {methods.map((m) => (
                      <span
                        key={m}
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${methodStyles[m]}`}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(number);
                      setCopied(key);
                      toast.success("Number copied!");
                      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
                    }}
                    className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                      isCopied
                        ? "bg-green-500/20 text-green-400"
                        : "bg-primary/10 text-primary hover:bg-primary/20"
                    }`}
                    title="Copy number"
                  >
                    {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Warning Notice */}
      <div className="rounded-xl bg-yellow-500/8 border border-yellow-500/20 p-4 space-y-2">
        <div className="flex items-start gap-2">
          <AlertTriangle size={16} className="text-yellow-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-yellow-400">Important Notice</p>
            <ul className="text-[11px] text-yellow-300/80 space-y-1 list-disc list-inside leading-relaxed">
              <li>These are <strong>personal payment numbers</strong>. Send money only to the numbers shown above.</li>
              <li>After payment, you <strong>must</strong> provide the full number you used to send money.</li>
              <li>If you send money to a wrong number by mistake, <strong>we will not be responsible</strong>.</li>
              <li>Your order will be processed after we verify your payment.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentInfoSection;
