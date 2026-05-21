import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CheckCircle, XCircle, Loader2, AlertTriangle } from "lucide-react";

type PaymentStatus = "verifying" | "success" | "failed" | "cancelled";

const PaymentCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PaymentStatus>("verifying");
  const [assignedKeys, setAssignedKeys] = useState<{ item_id: string; key: string }[]>([]);

  useEffect(() => {
    const urlStatus = searchParams.get("status");
    const invoiceId = searchParams.get("invoice_id");

    if (urlStatus === "cancelled") {
      setStatus("cancelled");
      return;
    }

    if (invoiceId) {
      verifyPayment(invoiceId);
    } else {
      setStatus("failed");
    }
  }, []);

  const verifyPayment = async (invoiceId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("uddoktapay", {
        body: {
          action: "verify-payment",
          invoice_id: invoiceId,
        },
      });

      if (error) throw error;

      if (data?.success && data?.status === "COMPLETED") {
        setStatus("success");
        if (data.assigned_keys?.length) {
          setAssignedKeys(data.assigned_keys);
        }
      } else {
        setStatus("failed");
      }
    } catch (err) {
      console.error("Payment verification error:", err);
      setStatus("failed");
    } finally {
      sessionStorage.removeItem("pending_order_id");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-24 pb-20 px-4">
        <div className="container mx-auto max-w-lg text-center">
          {status === "verifying" && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Loader2 size={64} className="mx-auto text-primary mb-4 animate-spin" />
              <h1 className="font-display text-3xl font-bold mb-3">Verifying Payment...</h1>
              <p className="text-muted-foreground">Please wait while we confirm your payment.</p>
            </motion.div>
          )}

          {status === "success" && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <CheckCircle size={64} className="mx-auto text-green-400 mb-4" />
              <h1 className="font-display text-3xl font-bold mb-3">
                Payment <span className="text-gradient-pink">Successful!</span>
              </h1>
              <p className="text-muted-foreground mb-6">
                Your payment has been verified and your order is being processed.
                {assignedKeys.length > 0
                  ? " Your product key(s) have been assigned automatically!"
                  : " Your product key will be delivered shortly."}
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => navigate("/dashboard")}
                  className="rounded-xl bg-primary px-6 py-3 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
                >
                  View My Orders
                </button>
                <button
                  onClick={() => navigate("/products")}
                  className="rounded-xl bg-secondary border border-border px-6 py-3 font-display text-sm font-semibold text-muted-foreground hover:text-foreground transition-all"
                >
                  Continue Shopping
                </button>
              </div>
            </motion.div>
          )}

          {status === "failed" && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <XCircle size={64} className="mx-auto text-destructive mb-4" />
              <h1 className="font-display text-3xl font-bold mb-3">Payment Failed</h1>
              <p className="text-muted-foreground mb-6">
                We couldn't verify your payment. If money was deducted, please contact support with your transaction details.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => navigate("/dashboard")}
                  className="rounded-xl bg-primary px-6 py-3 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
                >
                  View My Orders
                </button>
                <button
                  onClick={() => navigate("/contact")}
                  className="rounded-xl bg-secondary border border-border px-6 py-3 font-display text-sm font-semibold text-muted-foreground hover:text-foreground transition-all"
                >
                  Contact Support
                </button>
              </div>
            </motion.div>
          )}

          {status === "cancelled" && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <AlertTriangle size={64} className="mx-auto text-yellow-400 mb-4" />
              <h1 className="font-display text-3xl font-bold mb-3">Payment Cancelled</h1>
              <p className="text-muted-foreground mb-6">
                You cancelled the payment. Your order is still pending — you can try again from your dashboard.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => navigate("/dashboard")}
                  className="rounded-xl bg-primary px-6 py-3 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-all"
                >
                  View My Orders
                </button>
                <button
                  onClick={() => navigate("/products")}
                  className="rounded-xl bg-secondary border border-border px-6 py-3 font-display text-sm font-semibold text-muted-foreground hover:text-foreground transition-all"
                >
                  Continue Shopping
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PaymentCallback;
