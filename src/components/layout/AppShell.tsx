"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronRight, PanelLeftClose, PanelLeftOpen, Plus, Search } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useShop } from "@/hooks/useShop";
import { hrs, type Overview } from "@/lib/batsy";
import { ActivityFeed } from "./ActivityFeed";
import { CommandPalette } from "./CommandPalette";
import { NAV, isActive } from "./nav";
import { RecordSheet } from "./RecordSheet";
import { MobileDock } from "./MobileDock";
import { WorkspaceSidebar } from "./WorkspaceSidebar";

const preference = "df.sidebar.pinned";

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { me } = useAuth();
  const { data, isLoading, isError } = useShop<Overview>("overview", 5000);
  const [palette, setPalette] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [sidebarPreview, setSidebarPreview] = useState(false);
  const sidebarTrigger = useRef<HTMLButtonElement>(null);
  const [activityOpen, setActivityOpen] = useState(false);
  const gAt = useRef(0);

  useEffect(() => {
    try { setSidebarPinned(localStorage.getItem(preference) === "true"); } catch { /* storage is optional */ }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        setActivityOpen(false);
        setPalette((open) => !open);
        return;
      }
      const target = event.target as HTMLElement | null;
      if (activityOpen || palette || target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "") || event.metaKey || event.ctrlKey || event.altKey) return;
      if (key === "/") { event.preventDefault(); setPalette(true); return; }
      if (key === "g") { gAt.current = Date.now(); return; }
      if (Date.now() - gAt.current < 1200) {
        const hit = NAV.find((item) => item.key === key);
        gAt.current = 0;
        if (hit) { event.preventDefault(); router.push(hit.to); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activityOpen, palette, router]);

  useEffect(() => { setActivityOpen(false); setPalette(false); }, [path]);

  useEffect(() => {
    setSidebarPreview(false);
    if (!sidebarPinned && document.getElementById("workspace-sidebar")?.contains(document.activeElement)) {
      document.getElementById("main")?.focus();
    }
  }, [path, sidebarPinned]);

  function toggleSidebar() {
    const next = !sidebarPinned;
    setSidebarPinned(next);
    setSidebarPreview(false);
    try { localStorage.setItem(preference, String(next)); } catch { /* storage is optional */ }
    if (!next) sidebarTrigger.current?.focus();
  }

  function closeSidebarPreview() {
    setSidebarPreview(false);
    if (document.getElementById("workspace-sidebar")?.contains(document.activeElement)) sidebarTrigger.current?.focus();
  }

  const section = NAV.find((item) => isActive(path, item.to));
  const sidebarOpen = sidebarPinned || sidebarPreview;

  return (
    <div className="pd-shell" data-sidebar={sidebarPinned ? "pinned" : "auto"}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[70] focus:top-3 focus:left-3 pd-btn pd-btn-primary">Skip to content</a>
      <WorkspaceSidebar
        path={path}
        me={me}
        pinned={sidebarPinned}
        open={sidebarOpen}
        onPreviewChange={setSidebarPreview}
        onTogglePin={toggleSidebar}
        onDismiss={closeSidebarPreview}
      />

      <div className="pd-workspace">
        <header className="pd-topbar">
          <button ref={sidebarTrigger} type="button" className="pd-icon-button pd-sidebar-trigger"
            onClick={toggleSidebar} aria-controls="workspace-sidebar" aria-expanded={sidebarOpen}
            aria-label={sidebarPinned ? "Hide sidebar" : "Show and pin sidebar"}
            title={sidebarPinned ? "Hide sidebar" : "Show and pin sidebar"}>
            {sidebarPinned ? <PanelLeftClose size={19} aria-hidden /> : <PanelLeftOpen size={19} aria-hidden />}
          </button>
          {section && path !== "/dashboard" && (
            <nav aria-label="Breadcrumb" className="pd-breadcrumb">
              <span>{section.group}</span><ChevronRight size={13} aria-hidden />
              {path === section.to ? <span aria-current="page">{section.label}</span> : <><Link href={section.to}>{section.label}</Link><ChevronRight size={13} aria-hidden /><span aria-current="page">{path.endsWith("/link") ? "Link order" : "Order detail"}</span></>}
            </nav>
          )}
          <div className="pd-top-actions">
            <button onClick={() => setPalette(true)} className="pd-search-trigger" aria-label="Search records and commands" aria-haspopup="dialog">
              <Search size={16} aria-hidden /><span>Search workspace</span><kbd className="pd-kbd">Ctrl K</kbd>
            </button>
            {path !== "/dashboard" && <PrinterChip data={data} />}
            <button onClick={() => setActivityOpen(true)} className="pd-icon-button pd-notification-button" aria-label="Workstation notifications" aria-haspopup="dialog">
              <Bell size={17} aria-hidden />
            </button>
            {path !== "/orders" && path !== "/queue" && <Link href="/orders" className="pd-btn pd-btn-primary pd-top-create"><Plus size={16} /> New order</Link>}
          </div>
        </header>
        <main id="main" tabIndex={-1} className="pd-main">{children}</main>
      </div>

      <MobileDock path={path} searchOpen={palette} onSearch={() => setPalette(true)} onActivity={() => setActivityOpen(true)} />
      <RecordSheet open={activityOpen} onOpenChange={setActivityOpen} title="Notifications" description="Recent events from the workstation">
        {isLoading ? <p role="status" className="text-sm text-muted-foreground">Loading activity…</p> : isError ? <p role="status" className="text-sm text-muted-foreground">Workstation activity is unavailable.</p> : <ActivityFeed events={data?.events} limit={12} />}
      </RecordSheet>
      {palette && <CommandPalette open onClose={() => setPalette(false)} />}
    </div>
  );
}

function PrinterChip({ data }: { data?: Overview }) {
  const printer = data?.printer;
  const state = !data ? "Unknown" : !printer?.connected ? "Offline" : printer.paused ? "Paused" : printer.printing ? "Printing" : printer.done ? "Done" : "Idle";
  const label = state === "Printing" ? `Printing ${Math.round(printer?.progress ?? 0)}%` : state;
  const time = state === "Printing" && printer?.remaining_s ? ` · ${hrs(printer.remaining_s / 3600)} left` : "";
  const nodeColor =
    state === "Printing" ? "text-holo"
    : state === "Paused" ? "text-warning"
    : state === "Done" ? "text-success"
    : "text-muted-foreground";
  return (
    <Link href="/printer" className="pd-printer-chip" aria-label={`Printer: ${label}${time}`}>
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className={`${nodeColor} shrink-0`} aria-hidden>
        <polygon
          points="5,0.75 9.25,5 5,9.25 0.75,5"
          stroke="currentColor"
          strokeWidth="1.25"
          fill={state === "Printing" ? "currentColor" : "none"}
          fillOpacity={state === "Printing" ? "0.35" : "0"}
        />
      </svg>
      <span>Printer {label.toLowerCase()}</span>
    </Link>
  );
}
