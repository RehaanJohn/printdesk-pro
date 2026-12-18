"use client";

import { configuredBase, isRemoteCopy, setWorkstationBase } from "@/lib/workstation";
import { Cpu, Flame, Pause, Play, ShieldAlert, Square, Thermometer, Wifi, WifiOff } from "lucide-react";
import { useState } from "react";
import { STATUS_LABEL, STATUS_TONE, hrs, type Printer, type Run } from "@/lib/batsy";
import { useBatsyMe, useShopAction } from "@/hooks/useShop";

export function Pill({ status, className = "" }: { status: string; className?: string }) {
  const filled = ["printing", "slicing", "estimating", "ready"].includes(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xs px-2 py-0.5 font-display text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap ${STATUS_TONE[status] || "bg-muted text-muted-foreground border border-border"} ${className}`}
    >
      <svg width="7" height="7" viewBox="0 0 8 8" fill="none" aria-hidden className="shrink-0">
        <polygon
          points="4,0.75 7.25,4 4,7.25 0.75,4"
          stroke="currentColor"
          strokeWidth="1.25"
          fill={filled ? "currentColor" : "none"}
          fillOpacity={filled ? "0.4" : "0"}
        />
      </svg>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`pd-card p-4 sm:p-5 ${className}`}>{children}</div>;
}

export function PanelTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-border">
      <h2 className="pd-panel-title">{children}</h2>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub, tone = "" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string }) {
  return (
    <div className="pd-card px-4 py-3.5">
      <div className="pd-eyebrow">{label}</div>
      <div className={`text-[22px] leading-tight font-semibold mt-1.5 font-mono tabular-nums tracking-tight ${tone || "text-foreground"}`}>{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

export function Empty({ icon, title, sub }: { icon?: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="pd-empty">
      {icon && <div className="mb-2.5 text-brass/70">{icon}</div>}
      <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-foreground">{title}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1.5 max-w-sm leading-relaxed">{sub}</p>}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={`animate-spin h-5 w-5 text-primary ${className}`}
    >
      <circle cx="12" cy="12" r="9.5" stroke="var(--line)" strokeWidth="1.5" strokeDasharray="3 3" />
      <path d="M12 2.5A9.5 9.5 0 0 1 21.5 12" stroke="currentColor" strokeWidth="1.75" strokeLinecap="square" />
      <polygon points="12,8.5 15.5,12 12,15.5 8.5,12" stroke="var(--holo)" strokeWidth="1.1" strokeOpacity="0.85" />
    </svg>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center h-48" role="status">
      <Spinner className="h-7 w-7" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

export function Bar({ pct, tone = "bg-primary" }: { pct: number | null | undefined; tone?: string }) {
  const value = Math.max(0, Math.min(100, pct ?? 0));
  return (
    <div className="h-1.5 rounded-xs bg-raised border border-border/80 overflow-hidden" role="progressbar" aria-label="Progress" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full ${tone} transition-all duration-300`} style={{ width: `${value}%` }} />
    </div>
  );
}

/** Batsy's pages need Batsy: on the workstation's copy of the site, over Tailscale. Otherwise say why. */
/** Online copy only: where the workstation is (its Tailscale HTTPS address), kept in this browser. */
function WorkstationAddress() {
  const [v, setV] = useState(configuredBase());
  const [err, setErr] = useState("");
  return (
    <form
      className="mt-5 flex flex-col sm:flex-row gap-2 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        try { setWorkstationBase(v); location.reload(); } catch (x) { setErr(x instanceof Error ? x.message : "Not an address"); }
      }}
    >
      <input aria-label="Workstation HTTPS address" aria-invalid={!!err} value={v} onChange={(e) => setV(e.target.value)} placeholder="https://workstation.your-tailnet.ts.net" className="pd-input flex-1 min-w-0 font-mono text-xs" />
      <button className="pd-btn pd-btn-primary" type="submit">Save &amp; retry</button>
      {err && <p role="alert" className="text-xs text-rose-400 sm:basis-full">{err}</p>}
    </form>
  );
}

export function BatsyGate({ children, fullScreen = false }: { children: React.ReactNode; fullScreen?: boolean }) {
  const { me, error, loading } = useBatsyMe();
  if (loading) return fullScreen ? <div className="min-h-screen grid place-items-center"><Loading /></div> : <Loading />;
  if (me) return <>{children}</>;
  const denied = error?.status === 401 || error?.status === 403;
  const unreachable = !error || error.status === 0;
  const remote = isRemoteCopy();
  const title = denied ? "PrintDesk access required"
    : unreachable ? "Can’t reach the workstation"
    : error.status === 404 ? "PrintDesk endpoint unavailable"
    : error.status === 504 ? "The workstation took too long to respond"
    : "PrintDesk couldn’t complete sign-in";
  const message = unreachable
    ? remote
      ? "Check that the workstation is online and that you’re on its Tailscale network. If the direct address works, check this site’s Local network access permission in your browser."
      : "Check that the workstation and Batsy are running, then try again."
    : error.message;
  const panel = (
    <Panel className="pd-reticle max-w-xl mx-auto text-center py-11 px-6">
      <div className="size-12 mx-auto border border-line bg-raised text-primary grid place-items-center mb-4 [clip-path:polygon(6px_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%,0_6px)]">
        {denied ? <ShieldAlert className="size-5" strokeWidth={1.6} /> : <Cpu className="size-5" strokeWidth={1.6} />}
      </div>
      {fullScreen ? <h1 className="pd-section-title text-base">{title}</h1> : <h2 className="pd-section-title text-base">{title}</h2>}
      <p className="text-sm text-muted-foreground mt-2.5 leading-relaxed">{message}</p>
      {!denied && remote && <WorkstationAddress />}
      <button className="pd-btn pd-btn-outline mt-6" onClick={() => location.reload()}>Try again</button>
    </Panel>
  );
  return fullScreen ? <div className="min-h-screen grid place-items-center px-4">{panel}</div> : panel;
}

const TICKS = Array.from({ length: 24 }, (_, i) => i * 15);

function AstrolabeDial({
  pct,
  active,
  paused,
  done,
  connected,
  thermalPct,
}: {
  pct: number;
  active: boolean;
  paused: boolean;
  done: boolean;
  connected: boolean;
  thermalPct: number;
}) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const progress = active ? Math.max(0, Math.min(100, pct)) : done ? 100 : 0;
  const dashOffset = c - (progress / 100) * c;

  const innerR = 29;
  const innerC = 2 * Math.PI * innerR;
  const heatOffset = innerC - (Math.max(0, Math.min(100, thermalPct)) / 100) * innerC;

  const arcColor = !connected
    ? "var(--line)"
    : paused
      ? "var(--warning)"
      : active
        ? "var(--holo)"
        : done
          ? "var(--success)"
          : "var(--brass)";

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden
      className="size-20 sm:size-24 shrink-0 select-none"
    >
      {/* Outer machined brass ring */}
      <circle cx="50" cy="50" r="47" stroke="var(--border)" strokeWidth="1" />
      <circle cx="50" cy="50" r="38" stroke="var(--line)" strokeWidth="1" strokeOpacity="0.65" />
      <circle cx="50" cy="50" r="29" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 3" />

      {/* 24 calibrated Vernier degree ticks */}
      {TICKS.map((deg) => {
        const major = deg % 90 === 0;
        return (
          <line
            key={deg}
            x1="50"
            y1={major ? "3.5" : "5.5"}
            x2="50"
            y2={major ? "9.5" : "8.5"}
            stroke={major ? "var(--brass)" : "var(--line)"}
            strokeWidth={major ? "1.3" : "0.85"}
            transform={`rotate(${deg} 50 50)`}
          />
        );
      })}

      {/* Inner molten-amber thermal readiness arc */}
      {connected && thermalPct > 2 && (
        <circle
          cx="50"
          cy="50"
          r={innerR}
          stroke="var(--primary)"
          strokeOpacity="0.7"
          strokeWidth="1.6"
          strokeDasharray={innerC}
          strokeDashoffset={heatOffset}
          transform="rotate(-90 50 50)"
          className="transition-[stroke-dashoffset] duration-700"
        />
      )}

      {/* Primary G-code completion arc */}
      {(active || done) && (
        <circle
          cx="50"
          cy="50"
          r={r}
          stroke={arcColor}
          strokeWidth="2.4"
          strokeDasharray={c}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 50 50)"
          className="transition-[stroke-dashoffset] duration-500"
        />
      )}

      {/* Center sacred geometry & azimuth crosshairs */}
      <line x1="50" y1="22" x2="50" y2="78" stroke="var(--line)" strokeWidth="0.75" strokeOpacity="0.5" />
      <line x1="22" y1="50" x2="78" y2="50" stroke="var(--line)" strokeWidth="0.75" strokeOpacity="0.5" />
      <polygon
        points="50,38 62,50 50,62 38,50"
        stroke={arcColor}
        strokeWidth="1.15"
        fill={active ? arcColor : "none"}
        fillOpacity={active ? "0.1" : "0"}
      />
      <circle cx="50" cy="50" r="2.2" fill={arcColor} />
    </svg>
  );
}

/** The printer, live: what it's doing, temperatures, and (admin) pause / resume / stop with a reason.
 *  Wide when it has room (a container query), a stacked card when it doesn't. */
export function PrinterCard({ printer, running, admin, next }: { printer: Printer | null | undefined; running?: Run | null; admin: boolean; next?: React.ReactNode }) {
  const act = useShopAction("queue");
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const p = printer;
  const active = !!(p?.printing || p?.paused);
  const state = !p ? "No printer" : !p.connected ? "Offline" : p.paused ? "Paused" : p.printing ? "Printing" : p.done ? "Finished" : "Idle";
  const tone =
    !p?.connected ? "text-muted-foreground"
    : p.paused ? "text-warning"
    : p.printing ? "text-holo"
    : p.done ? "text-success"
    : "text-primary";
  const lintel =
    !p?.connected ? "bg-line"
    : p.paused ? "bg-warning"
    : p.printing ? "bg-holo"
    : p.done ? "bg-success"
    : "bg-brass";
  const eta = p?.remaining_s ? new Date(Date.now() + p.remaining_s * 1000).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : null;
  const pct = Math.round(p?.progress || 0);
  const thermalPct = p?.connected ? Math.min(100, Math.round(((p.hotend || 0) / Math.max(p.hotend_target || 210, 1)) * 100)) : 0;

  return (
    <section className="pd-card pd-reticle relative overflow-hidden @container" aria-label="Printer">
      <div className={`h-0.5 ${lintel}`} aria-hidden />
      <div className="flex items-center gap-3 px-4 sm:px-5 h-12 border-b border-border bg-sidebar/55">
        <h2 className="pd-panel-title">Ender-5 Pro</h2>
        <span className={`inline-flex items-center gap-1.5 font-display text-[11px] font-semibold uppercase tracking-[0.14em] ${tone}`}>
          <svg width="7" height="7" viewBox="0 0 8 8" fill="none" aria-hidden>
            <polygon points="4,0.75 7.25,4 4,7.25 0.75,4" stroke="currentColor" strokeWidth="1.25" fill={active ? "currentColor" : "none"} fillOpacity="0.4" />
          </svg>
          {state}
        </span>
        <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          {p?.connected ? <Wifi className="size-3.5 text-holo" /> : <WifiOff className="size-3.5" />}
          <span className="hidden sm:inline">{p?.connected ? (p.streaming ? "USB · streaming" : "USB") : "Not connected"}</span>
        </span>
      </div>

      <div className="p-4 sm:p-5 grid gap-5 @2xl:grid-cols-[1fr_auto] @2xl:items-center">
        <div className="min-w-0 flex items-center gap-4 sm:gap-5">
          <AstrolabeDial
            pct={pct}
            active={active}
            paused={!!p?.paused}
            done={!!p?.done}
            connected={!!p?.connected}
            thermalPct={thermalPct}
          />
          <div className="min-w-0 flex-1">
            {active ? (
              <>
                <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                  <div className={`pd-display !my-0 tabular-nums ${p?.paused ? "text-warning" : "text-holo"}`}>
                    {pct}
                    <span className="text-2xl text-muted-foreground tracking-normal ml-0.5">%</span>
                  </div>
                  <div className="pb-1 min-w-0">
                    <div className="text-sm font-semibold truncate" title={p?.job || ""}>{p?.job}</div>
                    <div className="text-xs text-muted-foreground mt-1 font-mono tabular-nums">
                      {p?.remaining_s ? <>{hrs(p.remaining_s / 3600)} left · done ~{eta}</> : "Working out the time…"}
                    </div>
                  </div>
                </div>
                <div className="mt-3.5"><Bar pct={p?.progress} tone={p?.paused ? "bg-warning" : "bg-holo"} /></div>
              </>
            ) : (
              <div>
                <div className="font-display text-lg sm:text-xl font-medium uppercase tracking-[0.08em]">
                  {!p?.connected ? "Printer offline" : p.done ? "Print finished" : "Ready for the next job"}
                </div>
                <div className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {!p?.connected ? "Switch it on and plug the USB cable into the workstation." : p.done ? "Take it off once the bed is cool, then start the next one." : "The bed is free. Start the top of the queue below."}
                </div>
                {next && <div className="mt-4">{next}</div>}
              </div>
            )}
          </div>
        </div>

        {p?.connected && (
          <div className="flex gap-3 @2xl:flex-col @2xl:w-56">
            <Temp icon={<Flame className="size-3.5 text-primary" />} label="Nozzle" now={p.hotend} target={p.hotend_target} max={260} />
            <Temp icon={<Thermometer className="size-3.5 text-holo" />} label="Bed" now={p.bed} target={p.bed_target} max={110} />
          </div>
        )}
      </div>

      {admin && active && (
        <div className="flex gap-2 px-4 sm:px-5 pb-4 sm:pb-5 -mt-1">
          {p?.paused ? (
            <button className="pd-btn pd-btn-primary" onClick={() => act.mutate({ action: "resume" })}><Play />Resume</button>
          ) : (
            <button className="pd-btn pd-btn-ghost" onClick={() => act.mutate({ action: "pause" })}><Pause />Pause</button>
          )}
          <button className="pd-btn pd-btn-ghost text-rose-300 hover:!border-rose-500/50" onClick={() => setAsking(true)}><Square />Stop</button>
        </div>
      )}
      {running && !active && <div className="font-mono text-xs text-muted-foreground px-5 pb-4 -mt-2">Recording the last run…</div>}

      {asking && (
        <div className="absolute inset-0 bg-popover/[0.97] backdrop-blur-xs p-5 flex flex-col justify-center gap-3 pd-fade-in" role="dialog" aria-label="Stop the print">
          <div className="font-display text-sm font-semibold uppercase tracking-[0.1em]">Stop {p?.job}?</div>
          <div className="text-xs text-muted-foreground max-w-prose leading-relaxed">Batsy books the filament and time used so far as a loss (also on the order&apos;s failed prints). The job waits for a reprint.</div>
          <div className="flex flex-wrap gap-1.5">
            {["Spaghetti / detached", "Bed adhesion", "Layer shift", "Filament ran out", "Clog / under-extrusion", "Wrong settings", "Customer changed mind"].map((r) => (
              <button
                key={r}
                onClick={() => setReason(r)}
                className={`text-[11px] rounded-xs px-2.5 h-8 border transition-colors cursor-pointer ${reason === r ? "border-primary bg-primary/12 text-primary font-medium" : "border-line bg-raised text-muted-foreground hover:text-foreground hover:border-brass"}`}
              >
                {r}
              </button>
            ))}
          </div>
          <label className="sr-only" htmlFor="pd-stop-why">Why</label>
          <input id="pd-stop-why" className="pd-input" placeholder="Or say why…" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2 justify-end">
            <button className="pd-btn pd-btn-ghost" onClick={() => setAsking(false)}>Keep printing</button>
            <button className="pd-btn pd-btn-danger" onClick={() => { act.mutate({ action: "stop", reason }); setAsking(false); setReason(""); }}>Stop the print</button>
          </div>
        </div>
      )}
    </section>
  );
}

function Temp({ icon, label, now, target, max }: { icon: React.ReactNode; label: string; now: number | null; target: number; max: number }) {
  const n = Math.round(now || 0);
  const heating = target > 0 && Math.abs(n - target) > 3;
  return (
    <div className="flex-1 rounded-sm border border-border bg-raised px-3.5 py-2.5">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5 font-display uppercase tracking-[0.12em] text-[10px] font-semibold">{icon}{label}</span>
        {target > 0 && <span className={`font-mono text-[11px] ${heating ? "text-warning" : "text-holo"}`}>→ {Math.round(target)}°</span>}
      </div>
      <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{n}°</div>
      <div className="mt-1.5 h-1 rounded-xs bg-background border border-border/60 overflow-hidden">
        <div
          className={`h-full transition-all duration-700 ${heating ? "bg-warning" : target > 0 ? "bg-primary" : "bg-line"}`}
          style={{ width: `${Math.min(100, (100 * n) / max)}%` }}
        />
      </div>
    </div>
  );
}
