"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronRight, Layers3, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Search } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useShop } from "@/hooks/useShop";
import { hrs, type Overview } from "@/lib/batsy";
import { ActivityFeed } from "./ActivityFeed";
import { CommandPalette } from "./CommandPalette";
import { NAV, isActive, type NavItem } from "./nav";
import { RecordSheet } from "./RecordSheet";

const preference = "df.sidebar.collapsed";
const groups = ["Business", "Production", "Content", "System"] as const;
const phoneRoutes = ["/dashboard", "/queue", "/orders", "/printer"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { me } = useAuth();
  const { data, isLoading, isError } = useShop<Overview>("overview", 5000);
  const [palette, setPalette] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [sheet, setSheet] = useState<"activity" | "navigation" | null>(null);
  const gAt = useRef(0);

  useEffect(() => {
    try { setCollapsed(localStorage.getItem(preference) === "true"); } catch { /* storage is optional */ }
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        setSheet(null);
        setPalette((open) => !open);
        return;
      }
      const target = event.target as HTMLElement | null;
      if (sheet || palette || target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName ?? "") || event.metaKey || event.ctrlKey || event.altKey) return;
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
  }, [palette, router, sheet]);

  useEffect(() => { setSheet(null); setPalette(false); }, [path]);

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(preference, String(next)); } catch { /* storage is optional */ }
  }

  const section = NAV.find((item) => isActive(path, item.to));
  const name = me?.name || me?.login || "Operator";
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  const activityButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  function closeSheet() {
    const trigger = sheet === "activity" ? activityButton : menuButton;
    setSheet(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }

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
          <Link href="/dashboard" className="md:hidden" aria-label="DreamForge home"><BrandMark /></Link>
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
            <button ref={activityButton} onClick={() => setSheet("activity")} className="pd-icon-button pd-notification-button" aria-label="Workstation notifications" aria-haspopup="dialog">
              <Bell size={17} aria-hidden />
            </button>
            {path !== "/orders" && path !== "/queue" && <Link href="/orders" className="pd-btn pd-btn-primary pd-top-create"><Plus size={16} /> New order</Link>}
          </div>
        </header>
        <main id="main" tabIndex={-1} className="pd-main">{children}</main>
      </div>

      <nav aria-label="Mobile navigation" className="pd-phone-nav">
        {phoneRoutes.map((route) => {
          const item = NAV.find((entry) => entry.to === route)!;
          const Icon = item.icon;
          const active = isActive(path, route);
          return <Link key={route} href={route} aria-current={active ? "page" : undefined}><Icon size={19} /><span>{item.label}</span></Link>;
        })}
        <button ref={menuButton} onClick={() => setSheet("navigation")} aria-haspopup="dialog"><MoreHorizontal size={20} /><span>More</span></button>
      </nav>
      <RecordSheet open={sheet === "activity"} onOpenChange={(open) => { if (!open) closeSheet(); }} title="Notifications" description="Recent events from the workstation">
        {isLoading ? <p role="status" className="text-sm text-muted-foreground">Loading activity…</p> : isError ? <p role="status" className="text-sm text-muted-foreground">Workstation activity is unavailable.</p> : <ActivityFeed events={data?.events} limit={12} />}
      </RecordSheet>
      <RecordSheet open={sheet === "navigation"} onOpenChange={(open) => { if (!open) closeSheet(); }} title="Workspace">
        <nav aria-label="All modules" className="space-y-4">
          {groups.map((group) => <div key={group}><div className="pd-nav-label">{group}</div>{NAV.filter((item) => item.group === group).map((item) => <SidebarLink key={item.to} item={item} active={isActive(path, item.to)} onClick={closeSheet} />)}</div>)}
        </nav>
      </RecordSheet>
      {palette && <CommandPalette open onClose={() => setPalette(false)} />}
    </div>
  );
}

function BrandMark() {
  return <span className="pd-brand-mark" aria-hidden><Layers3 size={19} strokeWidth={1.65} /></span>;
}

function SidebarLink({ item, active, onClick }: { item: NavItem; active: boolean; onClick?: () => void }) {
  const Icon = item.icon;
  return (
    <Link href={item.to} title={item.label} onClick={onClick} aria-label={item.label} aria-current={active ? "page" : undefined} className="pd-nav-link">
      <Icon size={17} strokeWidth={1.65} aria-hidden />
      <span className="pd-sidebar-copy">{item.label}</span>
    </Link>
  );
}

function PrinterChip({ data }: { data?: Overview }) {
  const printer = data?.printer;
  const state = !data ? "Unknown" : !printer?.connected ? "Offline" : printer.paused ? "Paused" : printer.printing ? "Printing" : printer.done ? "Done" : "Idle";
  const tone = state === "Printing" ? "text-emerald-300" : state === "Paused" ? "text-amber-300" : "text-muted-foreground";
  const label = state === "Printing" ? `Printing ${Math.round(printer?.progress ?? 0)}%` : state;
  const time = state === "Printing" && printer?.remaining_s ? ` · ${hrs(printer.remaining_s / 3600)} left` : "";
  return (
    <Link href="/printer" className="pd-printer-chip" aria-label={`Printer: ${label}${time}`}>
      <span className={`size-1.5 rounded-full bg-current ${tone}`} aria-hidden />
      <span>Printer {label.toLowerCase()}</span>
    </Link>
  );
}
