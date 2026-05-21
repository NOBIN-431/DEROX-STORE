import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getTier, getTierProgress, TIERS, EXP_PER_REFERRAL } from "@/lib/referralTiers";
import { Copy, Check, Share2, Users, Sparkles, Trophy, Gift, Link2 } from "lucide-react";
import { toast } from "sonner";

type Stats = {
  referral_code: string | null;
  exp: number;
  referral_count: number;
};

const ReferralPanel = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("referral_code, exp, referral_count")
        .eq("user_id", user.id)
        .single();
      if (data) setStats(data as Stats);
      setLoading(false);
    };
    load();
  }, [user]);

  if (loading || !stats) {
    return (
      <div className="rounded-2xl bg-secondary/40 border border-border p-6 animate-pulse">
        <div className="h-32" />
      </div>
    );
  }

  const code = stats.referral_code || "";
  const link = code
    ? `${window.location.origin}/auth?ref=${code}`
    : `${window.location.origin}/auth`;
  const { tier, progress, expForNext } = getTierProgress(stats.exp);
  const tierIndex = TIERS.findIndex((t) => t.name === tier.name);

  const copy = (value: string, field: string, label: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    toast.success(`${label} copied!`);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const share = async () => {
    const text = `Join DEROX STORE with my referral code ${code} 🎮\n${link}`;
    if (navigator.share) {
      try { await navigator.share({ title: "DEROX STORE", text, url: link }); } catch {}
    } else {
      copy(text, "share", "Share message");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative rounded-2xl overflow-hidden border border-primary/20 bg-secondary/40 mb-8"
    >
      {/* glow background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,hsl(var(--primary)/0.15),transparent_60%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,hsl(var(--accent)/0.12),transparent_60%)]" />

      <div className="relative p-6 sm:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center">
              <Gift size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight">Referral Program</h2>
              <p className="text-xs text-muted-foreground">Invite friends · Earn EXP · Climb the ranks</p>
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1">
            <Sparkles size={11} className="text-primary" /> +{EXP_PER_REFERRAL} EXP per signup
          </span>
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* LEFT: Tier card */}
          <div className={`relative rounded-xl bg-gradient-to-br ${tier.bg} p-5 ${tier.glow} overflow-hidden`}>
            <div className="absolute inset-0 bg-background/30" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-3xl">{tier.icon}</span>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-foreground/70">Current Rank</p>
                    <p className="font-display text-2xl font-black text-foreground drop-shadow">{tier.name}</p>
                  </div>
                </div>
                <Trophy size={22} className="text-foreground/80" />
              </div>

              {/* EXP bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-semibold text-foreground/90">
                  <span>{stats.exp} EXP</span>
                  {tier.nextExp !== null ? (
                    <span>{expForNext} EXP to {TIERS[tierIndex + 1]?.name}</span>
                  ) : (
                    <span>MAX RANK</span>
                  )}
                </div>
                <div className="h-2.5 rounded-full bg-background/40 overflow-hidden border border-foreground/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full bg-foreground/90 rounded-full"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 text-foreground/90">
                <Users size={14} />
                <span className="text-sm font-semibold">{stats.referral_count} friends invited</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Code + Link */}
          <div className="space-y-3">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5 block">Your Referral Code</label>
              <div className="flex items-center gap-2 rounded-xl bg-background/60 border border-border px-4 py-3 group hover:border-primary/40 transition-colors">
                <Sparkles size={14} className="text-primary shrink-0" />
                <span className="flex-1 font-mono font-bold tracking-[0.2em] text-foreground truncate">{code}</span>
                <button
                  onClick={() => copy(code, "code", "Code")}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                    copiedField === "code" ? "bg-green-500/20 text-green-400" : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  {copiedField === "code" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5 block">Your Referral Link</label>
              <div className="flex items-center gap-2 rounded-xl bg-background/60 border border-border px-4 py-3 hover:border-primary/40 transition-colors">
                <Link2 size={14} className="text-primary shrink-0" />
                <span className="flex-1 text-xs text-muted-foreground truncate">{link}</span>
                <button
                  onClick={() => copy(link, "link", "Link")}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
                    copiedField === "link" ? "bg-green-500/20 text-green-400" : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  {copiedField === "link" ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <button
              onClick={share}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity glow-pink-sm"
            >
              <Share2 size={15} /> Share with Friends
            </button>
          </div>
        </div>

        {/* Tier ladder */}
        <div className="mt-6 pt-5 border-t border-border/60">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3">Rank Tiers</p>
          <div className="grid grid-cols-5 gap-2">
            {TIERS.map((t, i) => {
              const reached = stats.exp >= t.minExp;
              const isCurrent = t.name === tier.name;
              return (
                <div
                  key={t.name}
                  className={`relative rounded-lg p-2.5 text-center border transition-all ${
                    isCurrent
                      ? "border-primary/60 bg-primary/10 scale-105"
                      : reached
                      ? "border-border bg-secondary/60"
                      : "border-border/40 bg-background/30 opacity-50"
                  }`}
                >
                  <div className="text-lg leading-none mb-1">{t.icon}</div>
                  <div className={`text-[10px] font-bold uppercase tracking-wider ${reached ? t.color : "text-muted-foreground"}`}>
                    {t.name}
                  </div>
                  <div className="text-[9px] text-muted-foreground mt-0.5">{t.minExp}+ EXP</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ReferralPanel;
