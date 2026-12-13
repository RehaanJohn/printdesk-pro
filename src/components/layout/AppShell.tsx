"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Search, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useShop } from "@/hooks/useShop";
import { hrs, type Overview } from "@/lib/batsy";
import { CommandPalette } from "./CommandPalette";
import { NAV, isActive, type NavItem } from "./nav";

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [palette, setPalette] = useState(false);
  const [more, setMore] = useState(false);
  const gAt = useRef(0);

  // ⌘K / Ctrl-K or "/" opens the palette; G then a letter jumps (G Q queue, G P printer…)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/") { e.preventDefault(); setPalette(true); return; }
      const k = e.key.toLowerCase();
      if (k === "g") { gAt.current = Date.now(); return; }
      if (Date.now() - gAt.current < 1200) {
        const hit = NAV.find((n) => n.key === k);
        gAt.current = 0;
        if (hit) { e.preventDefault(); router.push(hit.to); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  useEffect(() => setMore(false), [path]);

  const here = NAV.find((n) => isActive(path, n.to));

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[70] focus:top-3 focus:left-3 pd-btn pd-btn-primary">
        Skip to content
      </a>

      <Dock path={path} />

      <div className="md:pl-[var(--dock-w)] flex flex-col min-h-screen">
        <TopBar section={here} onSearch={() => setPalette(true)} />
        <main id="main" className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 md:pb-10">
          {children}
        </main>
      </div>

      <PhoneDock path={path} onMore={() => setMore(true)} />
      {more && <MoreSheet path={path} onClose={() => setMore(false)} />}
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  );
}

/* ---------- the mark: DreamForge hammer-and-anvil (public/brand/df-mark.png, tinted via mask) ---------- */
function Mark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 bg-primary transition-colors group-hover:bg-foreground ${className}`}
      style={{
        aspectRatio: "570 / 392",
        WebkitMask: "url(/brand/df-mark.png) center / contain no-repeat",
        mask: "url(/brand/df-mark.png) center / contain no-repeat",
      }}
    />
  );
}

/* ---------- desktop dock: a floating rail, tiles magnify on hover ---------- */
function Dock({ path }: { path: string }) {
  const { me } = useAuth();
  const groups = ["Production", "Business", "Content"] as const;
  const settings = NAV.find((n) => n.group === "System")!;
  const initials = (me?.name || me?.login || "?").split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join("");

  return (
    <aside
      aria-label="Main"
      className="pd-dock hidden md:flex fixed left-3 top-3 bottom-3 z-40 w-16 flex-col items-center rounded-2xl"
    >
      <Link href="/queue" aria-label="DreamForge home" className="group relative h-16 w-full grid place-items-center">
        <span className="absolute inset-x-3 bottom-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden />
        <span className="absolute size-10 rounded-full bg-primary/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden />
        <Mark className="w-9 relative" />
      </Link>

      <nav className="flex-1 w-full py-3 flex flex-col items-center gap-1.5">
        {groups.map((g, gi) => (
          <div key={g} className="w-full flex flex-col items-center gap-1.5" role="group" aria-label={g}>
            {gi > 0 && <div className="w-5 h-px bg-white/[0.07] my-1.5" aria-hidden />}
            {NAV.filter((n) => n.group === g).map((n) => (
              <DockItem key={n.to} item={n} active={isActive(path, n.to)} />
            ))}
          </div>
        ))}
      </nav>

      <div className="w-full flex flex-col items-center gap-2 pb-3 pt-3 relative">
        <span className="absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" aria-hidden />
        <DockItem item={settings} active={isActive(path, settings.to)} />
        <div
          title={`${me?.name || "Operator"} · ${me?.role === "admin" ? "Admin" : "Staff"}`}
          className="size-9 rounded-full bg-gradient-to-b from-gray-700 to-gray-900 ring-1 ring-white/10 grid place-items-center text-[11px] font-semibold text-foreground relative"
        >
          {initials}
          <span className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-[#0b0d10] ${me?.role === "admin" ? "bg-primary" : "bg-sky-400"}`} aria-hidden />
        </div>
      </div>
    </aside>
  );
}

function DockItem({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.to}
      aria-current={active ? "page" : undefined}
      aria-label={item.label}
      className="pd-dock-item group relative w-full flex justify-center outline-none"
    >
      {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-primary shadow-[0_0_12px_rgba(245,197,24,0.8)]" aria-hidden />}
      <span
        data-active={active || undefined}
        className={[
          "pd-dock-tile size-10 rounded-xl grid place-items-center",
          active ? "" : "text-sidebar-muted group-hover:text-foreground group-hover:bg-white/[0.06] group-focus-visible:bg-white/[0.06] group-focus-visible:text-foreground",
        ].join(" ")}
      >
        <Icon className="size-[19px]" strokeWidth={active ? 2.1 : 1.7} />
      </span>
      {/* name + shortcut */}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-full ml-4 top-1/2 -translate-y-1/2 z-50 flex items-center gap-2.5 whitespace-nowrap rounded-lg border border-line bg-popover/95 backdrop-blur px-3 py-1.5 text-[13px] font-medium text-foreground shadow-2xl opacity-0 -translate-x-1.5 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0"
      >
        {item.label}
        <span className="flex gap-1"><span className="pd-kbd">G</span><span className="pd-kbd">{item.key.toUpperCase()}</span></span>
      </span>
    </Link>
  );
}

/* ---------- top bar: where you are, search, the printer at a glance ---------- */
function TopBar({ section, onSearch }: { section?: NavItem; onSearch: () => void }) {
  return (
    <header className="sticky top-0 z-30 h-16 flex items-center gap-3 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-background via-background/90 to-background/0 backdrop-blur-[6px]">
      <Link href="/queue" className="group md:hidden flex items-center" aria-label="DreamForge home"><Mark className="w-8" /></Link>
      <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
        <span className="text-muted-foreground">{section?.group || "DreamForge"}</span>
        {section && <><span className="text-gray-700">/</span><span className="font-medium truncate">{section.label}</span></>}
      </div>

      <button
        onClick={onSearch}
        className="ml-auto md:ml-6 lg:ml-10 flex items-center gap-2.5 h-9 md:w-72 lg:w-80 pl-3.5 pr-2 rounded-full border border-white/[0.08] bg-white/[0.035] text-sm text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:border-primary/40 hover:text-foreground transition-colors"
        aria-label="Search pages or ask Batsy"
      >
        <Search className="size-4" />
        <span className="hidden md:inline flex-1 text-left">Jump to…</span>
        <span className="hidden md:flex gap-1"><span className="pd-kbd">⌘</span><span className="pd-kbd">K</span></span>
      </button>

      <div className="md:ml-auto flex items-center gap-2">
        <PrinterChip />
      </div>
    </header>
  );
}

function PrinterChip() {
  const { data } = useShop<Overview>("overview", 5000);
  const p = data?.printer;
  const waiting = data?.queue?.filter((j) => j.status !== "printing").length ?? 0;
  const state = !p || !p.connected ? "offline" : p.paused ? "paused" : p.printing ? "printing" : p.done ? "done" : "idle";
  const tone = { offline: "text-gray-500", paused: "text-amber-400", printing: "text-emerald-400", done: "text-sky-300", idle: "text-gray-400" }[state];
  const label =
    state === "printing"
      ? `${Math.round(p?.progress || 0)}%${p?.remaining_s ? ` · ${hrs(p.remaining_s / 3600)}` : ""}`
      : { offline: "Offline", paused: "Paused", done: "Done", idle: "Idle" }[state];

  return (
    <Link
      href="/printer"
      className="flex items-center gap-2.5 h-9 pl-3.5 pr-1.5 rounded-full border border-white/[0.08] bg-white/[0.035] text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] hover:border-primary/40 transition-colors"
      title={p?.job || "Printer"}
    >
      <span className={`${tone} ${state === "printing" ? "pd-live" : "inline-block size-2 rounded-full bg-current"}`} aria-hidden />
      <span className="font-mono tabular-nums text-foreground">{label}</span>
      {state === "printing" && (
        <span className="hidden lg:block w-16 h-1 rounded-full bg-gray-800 overflow-hidden" aria-hidden>
          <span className="block h-full bg-emerald-400" style={{ width: `${Math.max(2, p?.progress || 0)}%` }} />
        </span>
      )}
      <span className="h-6 min-w-6 px-2 rounded-full bg-black/40 border border-white/[0.06] grid place-items-center font-mono text-[11px] text-muted-foreground" title={`${waiting} waiting in the queue`}>
        {waiting}
      </span>
    </Link>
  );
}

/* ---------- phone dock ---------- */
function PhoneDock({ path, onMore }: { path: string; onMore: () => void }) {
  const items = NAV.filter((n) => n.phone);
  const order = [items[0], items[1], items[2], items[3]]; // queue, printer, new, slicer
  const restActive = NAV.some((n) => !n.phone && isActive(path, n.to));
  return (
    <nav
      aria-label="Main"
      className="pd-dock md:hidden fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 rounded-2xl"
    >
      <div className="grid grid-cols-5 h-[3.75rem]">
        {order.map((n) => {
          const Icon = n!.icon;
          const active = isActive(path, n!.to);
          if (n!.to === "/orders") {
            return (
              <Link key={n!.to} href={n!.to} aria-label="New order" aria-current={active ? "page" : undefined} className="grid place-items-center">
                <span className="size-11 rounded-xl bg-primary text-primary-foreground grid place-items-center shadow-[0_6px_24px_-6px_rgba(245,197,24,0.55)] active:scale-95 transition-transform">
                  <Icon className="size-5" strokeWidth={2.2} />
                </span>
              </Link>
            );
          }
          return (
            <Link
              key={n!.to}
              href={n!.to}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${active ? "text-primary" : "text-sidebar-muted"}`}
            >
              <Icon className="size-5" strokeWidth={active ? 2.2 : 1.8} />
              {n!.label}
            </Link>
          );
        })}
        <button onClick={onMore} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${restActive ? "text-primary" : "text-sidebar-muted"}`} aria-haspopup="dialog">
          <MoreHorizontal className="size-5" />
          More
        </button>
      </div>
    </nav>
  );
}

function MoreSheet({ path, onClose }: { path: string; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="More pages">
      <div className="absolute inset-0 bg-black/70 pd-fade-in" onClick={onClose} />
      <div className="absolute bottom-0 inset-x-0 rounded-t-2xl border-t border-line bg-popover p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pd-pop-in">
        <div className="flex items-center justify-between mb-3">
          <span className="pd-eyebrow">All pages</span>
          <button onClick={onClose} className="size-11 -mr-2 grid place-items-center text-muted-foreground" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = isActive(path, n.to);
            return (
              <Link
                key={n.to}
                href={n.to}
                className={`flex flex-col items-center justify-center gap-2 h-20 rounded-lg border text-xs ${active ? "border-primary/50 bg-primary/10 text-primary" : "border-border bg-raised text-foreground"}`}
              >
                <Icon className="size-5" />
                {n.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
