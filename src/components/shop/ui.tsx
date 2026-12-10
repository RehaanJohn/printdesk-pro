"use client";

import { configuredBase, isRemoteCopy, setWorkstationBase } from "@/lib/workstation";
import { Cpu, Flame, Pause, Play, ShieldAlert, Square, Thermometer, Wifi, WifiOff } from "lucide-react";
import { useState } from "react";
import { STATUS_LABEL, STATUS_TONE, hrs, type Printer, type Run } from "@/lib/batsy";
import { useBatsyMe, useShopAction } from "@/hooks/useShop";

export function Pill({ status, className = "" }: { status: string; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${STATUS_TONE[status] || "bg-muted text-muted-foreground"} ${className}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs ${className}`}>{children}</div>;
}

export function PanelTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-border">
      <h2 className="text-sm font-semibold text-foreground">{children}</h2>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub, tone = "" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-xl font-semibold mt-1 font-mono ${tone || "text-foreground"}`}>{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

export function Empty({ icon, title, sub }: { icon?: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-lg bg-muted/20 text-center px-6">
      {icon && <div className="mb-2 text-muted-foreground/50">{icon}</div>}
      <p className="text-xs font-medium text-foreground">{title}</p>
      {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return <div className={`animate-spin rounded-full h-5 w-5 border-b-2 border-primary ${className}`} />;
}

export function Loading() {
  return <div className="flex items-center justify-center h-48"><Spinner /></div>;
}

export function Bar({ pct, tone = "bg-primary" }: { pct: number | null | undefined; tone?: string }) {
  return (
    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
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
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="https://workstation.your-tailnet.ts.net" className="flex-1 px-3 py-2 rounded-md border border-border bg-background text-sm font-mono" />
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

/** The printer, live: what it's doing, temperatures, and (admin) pause / resume / stop with a reason. */
export function PrinterCard({ printer, running, admin }: { printer: Printer | null | undefined; running?: Run | null; admin: boolean }) {
  const act = useShopAction("queue");
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const p = printer;
  const state = !p ? "No printer" : !p.connected ? "Offline" : p.paused ? "Paused" : p.printing ? "Printing" : p.done ? "Finished" : "Idle";
  const tone = !p?.connected ? "text-muted-foreground" : p.printing ? "text-blue-300" : p.paused ? "text-amber-300" : "text-foreground";
  return (
    <Panel className="relative overflow-hidden">
      <PanelTitle right={<span className={`flex items-center gap-1.5 text-xs ${tone}`}>{p?.connected ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}{state}</span>}>
        Ender-5 Pro
      </PanelTitle>
      {p?.printing || p?.paused ? (
        <>
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm truncate">{p.job}</div>
              <div className="text-xs text-muted-foreground mt-1">{p.remaining_s ? `${hrs(p.remaining_s / 3600)} left` : "Working out the time…"}</div>
            </div>
            <div className="text-3xl font-semibold font-mono">{Math.round(p.progress || 0)}%</div>
          </div>
          <div className="mt-3"><Bar pct={p.progress} tone={p.paused ? "bg-amber-400" : "bg-primary"} /></div>
        </>
      ) : (
        <div className="text-sm text-muted-foreground">{p?.connected ? (p.done ? "Done: take it off once the bed is cool." : "Ready for the next job.") : "Switch it on and plug in the USB cable on the workstation."}</div>
      )}
      {p?.connected && (
        <div className="flex gap-5 mt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Flame className="size-3.5" />Nozzle <b className="font-mono text-foreground">{Math.round(p.hotend || 0)}°</b>{p.hotend_target ? <span>/{Math.round(p.hotend_target)}°</span> : null}</span>
          <span className="flex items-center gap-1.5"><Thermometer className="size-3.5" />Bed <b className="font-mono text-foreground">{Math.round(p.bed || 0)}°</b>{p.bed_target ? <span>/{Math.round(p.bed_target)}°</span> : null}</span>
        </div>
      )}
      {admin && (p?.printing || p?.paused) && (
        <div className="flex gap-2 mt-4">
          {p.paused ? (
            <button className="pd-btn pd-btn-ghost" onClick={() => act.mutate({ action: "resume" })}><Play className="size-4" />Resume</button>
          ) : (
            <button className="pd-btn pd-btn-ghost" onClick={() => act.mutate({ action: "pause" })}><Pause className="size-4" />Pause</button>
          )}
          <button className="pd-btn pd-btn-ghost text-rose-300" onClick={() => setAsking(true)}><Square className="size-4" />Stop</button>
        </div>
      )}
      {asking && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-sm p-5 flex flex-col justify-center gap-3">
          <div className="text-sm font-medium">Stop {p?.job}?</div>
          <div className="text-xs text-muted-foreground">Batsy works out the filament and time used so far and books it as a loss (also on the order&apos;s failed prints). The job waits for a reprint.</div>
          <div className="flex flex-wrap gap-1.5">
            {["Spaghetti / detached", "Bed adhesion", "Layer shift", "Filament ran out", "Clog / under-extrusion", "Wrong settings", "Customer changed mind"].map((r) => (
              <button key={r} onClick={() => setReason(r)} className={`text-[11px] rounded-full px-2.5 py-1 border ${reason === r ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>{r}</button>
            ))}
          </div>
          <input className="pd-input" placeholder="Or say why…" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2 justify-end">
            <button className="pd-btn pd-btn-ghost" onClick={() => setAsking(false)}>Keep printing</button>
            <button className="pd-btn pd-btn-danger" onClick={() => { act.mutate({ action: "stop", reason }); setAsking(false); setReason(""); }}>Stop the print</button>
          </div>
        </div>
      )}
      {running && !p?.printing && !p?.paused && <div className="text-xs text-muted-foreground mt-3">Recording the last run…</div>}
    </Panel>
  );
}
