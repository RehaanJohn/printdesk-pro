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
import { NAV, isActive, type NavItem } from "./nav";
import { RecordSheet } from "./RecordSheet";
import { MobileDock } from "./MobileDock";

const preference = "df.sidebar.collapsed";
const groups = ["Business", "Production", "Content", "System"] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { me } = useAuth();
  const { data, isLoading, isError } = useShop<Overview>("overview", 5000);
  const [palette, setPalette] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const gAt = useRef(0);

  useEffect(() => {
    try { setCollapsed(localStorage.getItem(preference) === "true"); } catch { /* storage is optional */ }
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

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(preference, String(next)); } catch { /* storage is optional */ }
  }

  const section = NAV.find((item) => isActive(path, item.to));
  const name = me?.name || me?.login || "Operator";
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <div className="pd-shell" data-sidebar={collapsed ? "compact" : "expanded"}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[70] focus:top-3 focus:left-3 pd-btn pd-btn-primary">Skip to content</a>
      <aside aria-label="Workspace" className="pd-sidebar">
        <Link href="/dashboard" className="pd-brand" aria-label="DreamForge home">
          <BrandMark />
          <span className="pd-sidebar-copy">
            <strong>DreamForge</strong>
            <small>Studio workspace</small>
          </span>
        </Link>
        <nav aria-label="Module navigation" className="pd-sidebar-nav">
          {groups.map((group) => (
            <div className="pd-nav-group" key={group}>
              <div className="pd-nav-label pd-sidebar-copy">{group}</div>
              {NAV.filter((item) => item.group === group).map((item) => <SidebarLink key={item.to} item={item} active={isActive(path, item.to)} />)}
            </div>
          ))}
        </nav>
        <div className="pd-sidebar-footer">
          <Link href="/settings" className="pd-profile" title={`${name} · ${me?.role === "admin" ? "Admin" : "Staff"}`}>
            <span className="pd-avatar" aria-hidden>{initials}</span>
            <span className="pd-sidebar-copy"><strong>{name}</strong><small>{me?.role === "admin" ? "Administrator" : "Staff"}</small></span>
            <span className="sr-only">Profile and permissions</span>
          </Link>
          <button className="pd-sidebar-toggle" onClick={toggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>
      </aside>

      <div className="pd-workspace">
        <header className="pd-topbar">
          {section && (
            <nav aria-label="Breadcrumb" className="pd-breadcrumb">
              <span>{section.group}</span><ChevronRight size={13} aria-hidden />
              {path === section.to ? <span aria-current="page">{section.label}</span> : <><Link href={section.to}>{section.label}</Link><ChevronRight size={13} aria-hidden /><span aria-current="page">{path.endsWith("/link") ? "Link order" : "Order detail"}</span></>}
            </nav>
          )}
          <div className="pd-top-actions">
            <button onClick={() => setPalette(true)} className="pd-search-trigger" aria-label="Search records and commands" aria-haspopup="dialog">
              <Search size={16} aria-hidden /><span>Search workspace</span><kbd className="pd-kbd">Ctrl K</kbd>
            </button>
            <PrinterChip data={data} />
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

function BrandMark() {
  return (
    <span className="pd-brand-mark" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <polygon points="12,3 21,19 3,19" />
        <polygon points="12,9.5 16.5,17.5 7.5,17.5" strokeOpacity="0.65" />
        <line x1="12" y1="3" x2="12" y2="9.5" strokeOpacity="0.55" />
      </svg>
    </span>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link href={item.to} title={item.label} aria-label={item.label} aria-current={active ? "page" : undefined} className="pd-nav-link">
      <Icon size={17} strokeWidth={1.6} aria-hidden />
      <span className="pd-sidebar-copy">{item.label}</span>
    </Link>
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
