import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, Send, MessageSquare, Filter } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Review {
  id: string;
  user_name: string;
  rating: number;
  message: string;
  created_at: string;
}

type FilterType = "all" | "5" | "4" | "3" | "recent";

const StarRating = ({
  rating,
  onRate,
  interactive = false,
  size = 18,
}: {
  rating: number;
  onRate?: (r: number) => void;
  interactive?: boolean;
  size?: number;
}) => {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type={interactive ? "button" : undefined}
          disabled={!interactive}
          onClick={() => onRate?.(i)}
          onMouseEnter={() => interactive && setHover(i)}
          onMouseLeave={() => interactive && setHover(0)}
          className={`transition-all duration-150 ${interactive ? "cursor-pointer hover:scale-110" : "cursor-default"}`}
        >
          <Star
            size={size}
            className={`transition-colors ${
              i <= (hover || rating) ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground/30"
            }`}
          />
        </button>
      ))}
    </div>
  );
};

const Reviews = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", rating: 0, message: "" });

  const fetchReviews = async () => {
    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false });
    if (data) setReviews(data as Review[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Please enter your name");
    if (form.rating === 0) return toast.error("Please select a rating");
    if (!form.message.trim()) return toast.error("Please enter your feedback");
    if (form.message.trim().length < 10) return toast.error("Feedback must be at least 10 characters");

    setSubmitting(true);
    try {
      const { error } = await supabase.from("reviews").insert({
        user_name: form.name.trim(),
        rating: form.rating,
        message: form.message.trim(),
      });
      if (error) throw error;

      // Send to Discord webhook via edge function
      try {
        await supabase.functions.invoke("discord-review-webhook", {
          body: {
            user_name: form.name.trim(),
            rating: form.rating,
            message: form.message.trim(),
          },
        });
      } catch {
        // Webhook failure shouldn't block the review submission
      }

      toast.success("Thank you for your feedback!");
      setForm({ name: "", rating: 0, message: "" });
      fetchReviews();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to submit feedback");
    }
    setSubmitting(false);
  };

  const filteredReviews = reviews.filter((r) => {
    if (filter === "5") return r.rating === 5;
    if (filter === "4") return r.rating === 4;
    if (filter === "3") return r.rating <= 3;
    return true;
  });

  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const ratingCounts = [5, 4, 3, 2, 1].map((r) => ({
    stars: r,
    count: reviews.filter((rev) => rev.rating === r).length,
    pct: reviews.length > 0 ? (reviews.filter((rev) => rev.rating === r).length / reviews.length) * 100 : 0,
  }));

  const filters: { id: FilterType; label: string }[] = [
    { id: "all", label: "All Reviews" },
    { id: "5", label: "5 Star" },
    { id: "4", label: "4 Star" },
    { id: "3", label: "≤3 Star" },
    { id: "recent", label: "Recent" },
  ];

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <Navbar />

        <main className="pt-24 pb-20 px-4">
          <div className="container mx-auto max-w-6xl">
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
              <h1 className="font-display text-4xl md:text-5xl font-bold mb-3">
                Customer <span className="text-gradient-pink">Reviews</span>
              </h1>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                See what our customers say about us. Your feedback helps us improve!
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left: Summary + Form */}
              <div className="lg:col-span-1 space-y-6">
                {/* Rating Summary */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="rounded-2xl border border-border bg-card p-6"
                >
                  <div className="text-center mb-5">
                    <p className="font-display text-5xl font-bold text-primary">{avgRating.toFixed(1)}</p>
                    <StarRating rating={Math.round(avgRating)} size={20} />
                    <p className="text-xs text-muted-foreground mt-1">{reviews.length} reviews</p>
                  </div>
                  <div className="space-y-2">
                    {ratingCounts.map((rc) => (
                      <div key={rc.stars} className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground w-3">{rc.stars}</span>
                        <Star size={12} className="text-yellow-400 fill-yellow-400" />
                        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${rc.pct}%` }}
                            transition={{ duration: 0.6, delay: 0.2 }}
                            className="h-full rounded-full bg-yellow-400"
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-6 text-right">{rc.count}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* Feedback Form */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="rounded-2xl border border-border bg-card p-6"
                >
                  <h3 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
                    <MessageSquare size={18} className="text-primary" /> Leave Feedback
                  </h3>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Your Name</label>
                      <Input
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="Enter your name"
                        maxLength={50}
                        className="bg-background border-border"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Rating</label>
                      <StarRating rating={form.rating} onRate={(r) => setForm((f) => ({ ...f, rating: r }))} interactive size={28} />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Your Feedback</label>
                      <textarea
                        value={form.message}
                        onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                        placeholder="Tell us about your experience..."
                        maxLength={500}
                        rows={4}
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <p className="text-[10px] text-muted-foreground text-right mt-0.5">{form.message.length}/500</p>
                    </div>
                    <Button type="submit" disabled={submitting} className="w-full rounded-xl gap-2">
                      {submitting ? (
                        <span className="animate-spin h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" />
                      ) : (
                        <Send size={14} />
                      )}
                      Submit Feedback
                    </Button>
                  </form>
                </motion.div>
              </div>

              {/* Right: Reviews List */}
              <div className="lg:col-span-2">
                {/* Filters */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="flex items-center gap-2 mb-6 flex-wrap"
                >
                  <Filter size={14} className="text-muted-foreground" />
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        filter === f.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground border border-border"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </motion.div>

                {/* Review Cards */}
                {loading ? (
                  <div className="text-center py-20">
                    <span className="animate-spin inline-block h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full" />
                  </div>
                ) : filteredReviews.length === 0 ? (
                  <div className="text-center py-20 rounded-xl border border-border bg-card">
                    <MessageSquare size={32} className="mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-muted-foreground text-sm">No reviews found</p>
                    <p className="text-muted-foreground/60 text-xs mt-1">Be the first to leave a review!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <AnimatePresence mode="popLayout">
                      {filteredReviews.map((review, i) => (
                        <motion.div
                          key={review.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ delay: i * 0.04 }}
                          className="group rounded-xl border border-border bg-card p-5 hover:border-primary/20 hover:shadow-[0_0_20px_hsl(var(--primary)/0.05)] transition-all duration-300"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-display font-bold text-sm mb-2">
                                {review.user_name.charAt(0).toUpperCase()}
                              </div>
                              <p className="font-medium text-sm">{review.user_name}</p>
                            </div>
                            <StarRating rating={review.rating} size={14} />
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed mb-3">{review.message}</p>
                          <p className="text-[10px] text-muted-foreground/60">
                            {new Date(review.created_at).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </p>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </PageTransition>
  );
};

export default Reviews;
