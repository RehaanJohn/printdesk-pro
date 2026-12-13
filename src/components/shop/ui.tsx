"use client";

import { configuredBase, isRemoteCopy, setWorkstationBase } from "@/lib/workstation";
import { Cpu, Flame, Pause, Play, ShieldAlert, Square, Thermometer, Wifi, WifiOff } from "lucide-react";
import { useState } from "react";
import { STATUS_LABEL, STATUS_TONE, hrs, type Printer, type Run } from "@/lib/batsy";
import { useBatsyMe, useShopAction } from "@/hooks/useShop";

export function Pill({ status, className = "" }: { status: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${STATUS_TONE[status] || "bg-muted text-muted-foreground"} ${className}`}>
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
      <h2 className="pd-eyebrow text-foreground/80">{children}</h2>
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
    <div className="flex flex-col items-center justify-center py-10 border border-dashed border-line rounded-lg text-center px-6">
      {icon && <div className="mb-2 text-muted-foreground/50">{icon}</div>}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1 max-w-sm">{sub}</p>}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <div className={`animate-spin rounded-full h-5 w-5 border-2 border-line border-t-primary ${className}`} />;
}

export function Loading() {
  return <div className="flex items-center justify-center h-48"><Spinner /></div>;
}

export function Bar({ pct, tone = "bg-primary" }: { pct: number | null | undefined; tone?: string }) {
  return (
    <div className="h-1.5 rounded-full bg-gray-800 overflow-hidden">
      <div className={`h-full ${tone} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(100, pct || 0))}%` }} />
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
      className="mt-4 flex flex-col sm:flex-row gap-2 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        try { setWorkstationBase(v); location.reload(); } catch (x) { setErr(x instanceof Error ? x.message : "Not an address"); }
      }}
    >
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="https://workstation.your-tailnet.ts.net" className="pd-input flex-1 font-mono" />
      <button className="pd-btn pd-btn-primary" type="submit">Save &amp; retry</button>
      {err && <p className="text-xs text-rose-400 sm:basis-full">{err}</p>}
    </form>
  );
}

export function BatsyGate({ children, fullScreen = false }: { children: React.ReactNode; fullScreen?: boolean }) {
  const { me, error, loading } = useBatsyMe();
  if (loading) return fullScreen ? <div className="min-h-screen grid place-items-center"><Loading /></div> : <Loading />;
  if (me) return <>{children}</>;
  const offline = !error || [0, 404, 502, 504].includes(error.status);
  const remote = isRemoteCopy();
  const panel = (
    <Panel className="max-w-xl mx-auto text-center py-10">
      <div className="size-11 mx-auto rounded-lg bg-amber-500/10 text-amber-400 grid place-items-center mb-3">
        {offline ? <Cpu className="size-5" /> : <ShieldAlert className="size-5" />}
      </div>
      <h2 className="text-lg font-semibold">{offline ? "Can't reach the workstation from here" : "Batsy doesn't know you yet"}</h2>
      <p className="text-sm text-muted-foreground mt-2">
        {!offline
          ? error?.message
          : remote
            ? "Orders, the slicer and the printer live on the workstation. This copy reaches it over Tailscale, and Batsy works out who you are from your Tailscale connection. Check this device is connected to Tailscale (signed in to the right account), that the workstation is on, and that its address below is right."
            : "The slicer, printer and Batsy's brain live on the workstation. Open this site from the workstation's address over Tailscale (http://workstation:3000)."}
      </p>
      {offline && remote && <WorkstationAddress />}
      {error?.login && <p className="text-xs text-muted-foreground mt-3">Your Tailscale login: <span className="font-mono text-foreground">{error.login}</span> — ask the admin to add it in Batsy.</p>}
      <button className="pd-btn pd-btn-ghost mt-5" onClick={() => location.reload()}>Try again</button>
    </Panel>
  );
  return fullScreen ? <div className="min-h-screen grid place-items-center px-4">{panel}</div> : panel;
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
  const tone = !p?.connected ? "text-gray-500" : p.printing ? "text-emerald-400" : p.paused ? "text-amber-400" : p.done ? "text-sky-300" : "text-gray-400";
  const eta = p?.remaining_s ? new Date(Date.now() + p.remaining_s * 1000).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : null;
  const pct = Math.round(p?.progress || 0);

  return (
    <section className="pd-card relative overflow-hidden @container" aria-label="Printer">
      <div className={`h-0.5 ${p?.printing ? "bg-emerald-400" : p?.paused ? "bg-amber-400" : "bg-line"}`} aria-hidden />
      <div className="flex items-center gap-2.5 px-4 sm:px-5 h-12 border-b border-border">
        <span className={`${tone} ${p?.printing ? "pd-live" : "inline-block size-2 rounded-full bg-current"}`} aria-hidden />
        <h2 className="text-sm font-semibold">Ender-5 Pro</h2>
        <span className={`text-xs ${tone}`}>{state}</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          {p?.connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
          <span className="hidden sm:inline">{p?.connected ? (p.streaming ? "USB · streaming" : "USB") : "Not connected"}</span>
        </span>
      </div>

      <div className="p-4 sm:p-5 grid gap-5 @2xl:grid-cols-[1fr_auto] @2xl:items-center">
        <div className="min-w-0">
          {active ? (
            <>
              <div className="flex items-end gap-4">
                <div className="text-6xl @2xl:text-7xl font-semibold font-mono tabular-nums tracking-[-0.04em] leading-none text-primary">
                  {pct}
                  <span className="text-2xl text-muted-foreground tracking-normal">%</span>
                </div>
                <div className="pb-1 min-w-0">
                  <div className="text-sm font-medium truncate" title={p?.job || ""}>{p?.job}</div>
                  <div className="text-xs text-muted-foreground mt-1 font-mono tabular-nums">
                    {p?.remaining_s ? <>{hrs(p.remaining_s / 3600)} left · done ~{eta}</> : "Working out the time…"}
                  </div>
                </div>
              </div>
              <div className="mt-4"><Bar pct={p?.progress} tone={p?.paused ? "bg-amber-600" : "bg-primary"} /></div>
            </>
          ) : (
            <div>
              <div className="text-2xl font-semibold tracking-tight">{!p?.connected ? "Printer offline" : p.done ? "Print finished" : "Ready for the next job"}</div>
              <div className="text-sm text-muted-foreground mt-1">
                {!p?.connected ? "Switch it on and plug the USB cable into the workstation." : p.done ? "Take it off once the bed is cool, then start the next one." : "The bed is free. Start the top of the queue below."}
              </div>
              {next && <div className="mt-4">{next}</div>}
            </div>
          )}
        </div>

        {p?.connected && (
          <div className="flex gap-3 @2xl:flex-col @2xl:w-52">
            <Temp icon={<Flame className="size-3.5" />} label="Nozzle" now={p.hotend} target={p.hotend_target} max={260} />
            <Temp icon={<Thermometer className="size-3.5" />} label="Bed" now={p.bed} target={p.bed_target} max={110} />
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
      {running && !active && <div className="text-xs text-muted-foreground px-5 pb-4 -mt-2">Recording the last run…</div>}

      {asking && (
        <div className="absolute inset-0 bg-card/[0.97] p-5 flex flex-col justify-center gap-3 pd-fade-in" role="dialog" aria-label="Stop the print">
          <div className="text-sm font-semibold">Stop {p?.job}?</div>
          <div className="text-xs text-muted-foreground max-w-prose">Batsy books the filament and time used so far as a loss (also on the order&apos;s failed prints). The job waits for a reprint.</div>
          <div className="flex flex-wrap gap-1.5">
            {["Spaghetti / detached", "Bed adhesion", "Layer shift", "Filament ran out", "Clog / under-extrusion", "Wrong settings", "Customer changed mind"].map((r) => (
              <button key={r} onClick={() => setReason(r)} className={`text-[11px] rounded-md px-2.5 h-8 border transition-colors ${reason === r ? "border-primary bg-primary/10 text-primary" : "border-line text-muted-foreground hover:text-foreground"}`}>{r}</button>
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
    <div className="flex-1 rounded-md border border-border bg-raised px-3 py-2.5">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">{icon}{label}</span>
        {target > 0 && <span className={`font-mono ${heating ? "text-amber-300" : ""}`}>→ {Math.round(target)}°</span>}
      </div>
      <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{n}°</div>
      <div className="mt-1.5 h-1 rounded-full bg-gray-800 overflow-hidden">
        <div className={`h-full transition-all duration-700 ${target > 0 ? "bg-amber-500" : "bg-gray-600"}`} style={{ width: `${Math.min(100, (100 * n) / max)}%` }} />
      </div>
    </div>
  );
}
