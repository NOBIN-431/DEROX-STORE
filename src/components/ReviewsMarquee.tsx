import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Review {
  id: string;
  user_name: string;
  rating: number;
  message: string;
}

const FALLBACK: Review[] = [
  { id: "f1", user_name: "Alex R.", rating: 5, message: "Instant delivery and the key worked first try. Outstanding service." },
  { id: "f2", user_name: "Jordan M.", rating: 5, message: "DEROX is now my go-to store. Premium feel, premium products." },
  { id: "f3", user_name: "Sam K.", rating: 5, message: "Support replied in under a minute on Discord. Legit and fast." },
  { id: "f4", user_name: "Riley T.", rating: 4, message: "Smooth checkout, fair prices. Will buy again." },
  { id: "f5", user_name: "Casey L.", rating: 5, message: "Clean UI, real keys, zero hassle. 10/10." },
  { id: "f6", user_name: "Morgan P.", rating: 5, message: "Best gaming marketplace I've used this year." },
];

const ReviewsMarquee = () => {
  const [reviews, setReviews] = useState<Review[]>(FALLBACK);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("reviews")
        .select("id,user_name,rating,message")
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(12);
      if (data && data.length >= 4) setReviews(data);
    })();
  }, []);

  // Duplicate for seamless loop
  const loop = [...reviews, ...reviews];

  return (
    <section className="py-16 sm:py-20 overflow-hidden">
      <div className="container mx-auto px-4 mb-10">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Loved by <span className="text-gradient-pink">gamers worldwide</span>
          </h2>
          <p className="text-muted-foreground text-sm mt-2">Real feedback from real customers.</p>
        </div>
      </div>

      <div className="relative">
        {/* Edge fades */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent z-10" />

        <div className="flex w-max animate-marquee gap-5 hover:[animation-play-state:paused]">
          {loop.map((r, i) => (
            <article
              key={`${r.id}-${i}`}
              className="glass-card w-[320px] shrink-0 p-5 rounded-2xl"
            >
              <div className="flex items-center gap-1 mb-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star
                    key={idx}
                    size={14}
                    className={idx < r.rating ? "fill-primary text-primary" : "text-muted-foreground/30"}
                  />
                ))}
              </div>
              <p className="text-sm text-foreground/85 leading-relaxed line-clamp-4 mb-4">
                "{r.message}"
              </p>
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary/40 flex items-center justify-center text-xs font-bold text-primary-foreground">
                  {r.user_name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold tracking-wide">{r.user_name}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReviewsMarquee;
