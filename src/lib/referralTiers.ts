// EXP tier system for referrals
export type Tier = {
  name: string;
  minExp: number;
  nextExp: number | null;
  color: string;       // tailwind text color
  bg: string;          // tailwind bg gradient classes
  glow: string;        // shadow class
  icon: string;        // emoji
};

export const TIERS: Tier[] = [
  { name: "Bronze",   minExp: 0,    nextExp: 100,  color: "text-amber-400",  bg: "from-amber-700 to-amber-500",     glow: "shadow-[0_0_20px_rgba(217,119,6,0.4)]",   icon: "🥉" },
  { name: "Silver",   minExp: 100,  nextExp: 300,  color: "text-slate-200",  bg: "from-slate-500 to-slate-300",     glow: "shadow-[0_0_20px_rgba(148,163,184,0.5)]", icon: "🥈" },
  { name: "Gold",     minExp: 300,  nextExp: 700,  color: "text-yellow-300", bg: "from-yellow-600 to-yellow-300",   glow: "shadow-[0_0_25px_rgba(250,204,21,0.5)]",  icon: "🥇" },
  { name: "Platinum", minExp: 700,  nextExp: 1500, color: "text-cyan-200",   bg: "from-cyan-600 to-cyan-300",       glow: "shadow-[0_0_25px_rgba(34,211,238,0.5)]",  icon: "💎" },
  { name: "Diamond",  minExp: 1500, nextExp: null, color: "text-pink-300",   bg: "from-fuchsia-600 to-pink-400",    glow: "shadow-[0_0_30px_rgba(236,72,153,0.6)]",  icon: "💠" },
];

export const EXP_PER_REFERRAL = 100;

export function getTier(exp: number): Tier {
  let current = TIERS[0];
  for (const t of TIERS) if (exp >= t.minExp) current = t;
  return current;
}

export function getTierProgress(exp: number) {
  const tier = getTier(exp);
  if (tier.nextExp === null) return { tier, progress: 100, expIntoTier: exp - tier.minExp, expForNext: 0 };
  const span = tier.nextExp - tier.minExp;
  const into = exp - tier.minExp;
  return {
    tier,
    progress: Math.min(100, Math.round((into / span) * 100)),
    expIntoTier: into,
    expForNext: tier.nextExp - exp,
  };
}
