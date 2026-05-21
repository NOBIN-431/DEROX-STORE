import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface CurrencyBadgeProps {
  className?: string;
  size?: "sm" | "md";
}

const CurrencyBadge = forwardRef<HTMLSpanElement, CurrencyBadgeProps>(
  ({ className, size = "sm" }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-green-500/10 border border-green-500/20 font-semibold tracking-wide text-green-400",
          size === "sm" ? "text-[9px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5",
          className
        )}
      >
        <span className="leading-none">🇺🇸</span>
        <span>USD</span>
      </span>
    );
  }
);

CurrencyBadge.displayName = "CurrencyBadge";

export default CurrencyBadge;
