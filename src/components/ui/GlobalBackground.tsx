/** The night behind every page: deep black, a signal glow from the top right, a cold steel wash
 *  from the left, a fine grid that fades out and a vignette. Static, no WebGL, costs nothing. */
export function GlobalBackground() {
  return (
    <div aria-hidden className="fixed inset-0 -z-50 pointer-events-none bg-background">
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 50% at 85% -12%, rgba(245,197,24,0.11), transparent 70%)," +
            "radial-gradient(40% 45% at 0% 0%, rgba(102,137,173,0.10), transparent 70%)," +
            "radial-gradient(70% 60% at 50% 120%, rgba(245,197,24,0.035), transparent 70%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(80% 60% at 50% 0%, black, transparent 75%)",
          WebkitMaskImage: "radial-gradient(80% 60% at 50% 0%, black, transparent 75%)",
        }}
      />
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,0.55))" }} />
    </div>
  );
}
