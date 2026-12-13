/** The night behind every page: flat black, a faint signal glow up top, a fine grid that fades out.
 *  Static, no WebGL, so it costs nothing while the printer pages poll. */
export function GlobalBackground() {
  return (
    <div aria-hidden className="fixed inset-0 -z-50 pointer-events-none bg-background">
      <div
        className="absolute inset-x-0 top-0 h-[70vh]"
        style={{
          background:
            "radial-gradient(60% 55% at 78% -8%, rgba(245,197,24,0.075), transparent 70%), radial-gradient(45% 40% at 8% -10%, rgba(102,137,173,0.08), transparent 70%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "linear-gradient(to bottom, black, transparent 55%)",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent 55%)",
        }}
      />
    </div>
  );
}
