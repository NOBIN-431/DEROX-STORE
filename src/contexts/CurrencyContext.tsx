import { createContext, useContext, ReactNode, useCallback, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface CurrencyContextType {
  /** Format a BDT amount as USD (primary display) */
  formatPrice: (amountInBDT: number) => string;
  /** Format a BDT amount as ৳X,XXX */
  formatBDT: (amountInBDT: number) => string;
  /** The USD/BDT exchange rate */
  usdRate: number;
  loading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const [usdRate, setUsdRate] = useState<number>(0); // how many USD per 1 BDT
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("exchange-rates");
        if (!error && data?.rates) {
          const bdtRate = data.rates["BDT"] || 110;
          const usd = data.rates["USD"] || 1;
          setUsdRate(usd / bdtRate);
        } else {
          // Fallback: ~1 USD = 122 BDT
          setUsdRate(1 / 122);
        }
      } catch {
        setUsdRate(1 / 122);
      } finally {
        setLoading(false);
      }
    };
    fetchRates();
  }, []);

  const formatPrice = useCallback(
    (amountInBDT: number): string => {
      const usdAmount = amountInBDT * (usdRate || 1 / 122);
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(usdAmount);
    },
    [usdRate]
  );

  const formatBDT = useCallback(
    (amountInBDT: number): string => {
      return `৳${new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amountInBDT)}`;
    },
    []
  );

  return (
    <CurrencyContext.Provider value={{ formatPrice, formatBDT, usdRate, loading }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used within a CurrencyProvider");
  return context;
};
