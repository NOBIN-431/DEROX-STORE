/**
 * Premium animated background — pink → purple → black palette matching the DEROX logo.
 * GPU-friendly: pure CSS transforms + radial gradients + a static SVG noise overlay.
 */
const AnimatedBackground = () => {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
      {/* Base radial wash — soft pink top center */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 0%, hsl(327 100% 55% / 0.35), transparent 65%), radial-gradient(ellipse 60% 50% at 50% 100%, hsl(285 80% 45% / 0.22), transparent 70%)",
        }}
      />

      {/* Aurora blob — soft pink top */}
      <div
        aria-hidden
        className="absolute top-[-15%] left-1/2 -translate-x-1/2 h-[720px] w-[920px] rounded-full blur-[170px] animate-aurora-shift will-change-transform"
        style={{ background: "radial-gradient(circle, hsl(327 100% 60% / 0.55), transparent 70%)" }}
      />

      {/* Aurora blob — purple bottom-left */}
      <div
        aria-hidden
        className="absolute bottom-[-20%] left-[-8%] h-[620px] w-[620px] rounded-full blur-[150px] animate-aurora-shift-2 will-change-transform"
        style={{ background: "radial-gradient(circle, hsl(280 90% 55% / 0.4), transparent 70%)" }}
      />

      {/* Aurora blob — pink right mid */}
      <div
        aria-hidden
        className="absolute top-1/3 right-[-10%] h-[540px] w-[540px] rounded-full blur-[140px] animate-aurora-shift will-change-transform"
        style={{
          background: "radial-gradient(circle, hsl(310 100% 60% / 0.32), transparent 70%)",
          animationDelay: "-8s",
        }}
      />

      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(327 100% 70%) 1px, transparent 1px), linear-gradient(90deg, hsl(327 100% 70%) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      {/* Noise grain */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      {/* Vignette to deepen edges */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,hsl(0_0%_0%_/_0.85)_95%)]" />
    </div>
  );
};

export default AnimatedBackground;
