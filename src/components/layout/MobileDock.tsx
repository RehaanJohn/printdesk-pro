"use client";

import Link from "next/link";
import { Bell, LayoutGrid, Plus, Search } from "lucide-react";
import { NAV, isActive } from "./nav";
import { InstallDreamForge } from "./InstallDreamForge";

const pinned = [
  { route: "/dashboard", label: "Overview" },
  { route: "/queue", label: "Queue" },
  { route: "/orders", label: "New" },
  { route: "/printer", label: "Printer" },
] as const;

export function MobileDock({ path, launcherOpen, onLaunch, launcherButton }: {
  path: string;
  launcherOpen: boolean;
  onLaunch: () => void;
  launcherButton: React.Ref<HTMLButtonElement>;
}) {
  const inLauncher = !pinned.some(({ route }) => isActive(path, route));
  return (
    <nav className="pd-mobile-dock" aria-label="Workspace dock">
      {pinned.map(({ route, label }) => {
        const item = NAV.find((entry) => entry.to === route)!;
        const Icon = route === "/orders" ? Plus : item.icon;
        return (
          <Link key={route} href={route} className="pd-dock-item" data-create={route === "/orders" || undefined}
            aria-label={route === "/orders" ? item.label : undefined} aria-current={isActive(path, route) ? "page" : undefined}>
            <span className="pd-dock-icon"><Icon size={20} strokeWidth={1.8} aria-hidden /></span>
            <span>{label}</span>
          </Link>
        );
      })}
      <button type="button" className="pd-dock-item" ref={launcherButton} aria-haspopup="dialog" aria-expanded={launcherOpen}
        data-current={inLauncher || undefined} onClick={onLaunch}>
        <span className="pd-dock-icon"><LayoutGrid size={19} strokeWidth={1.8} aria-hidden /></span>
        <span>Apps</span>
      </button>
    </nav>
  );
}

export function DockLauncher({ path, onNavigate, onSearch, onActivity }: {
  path: string;
  onNavigate: () => void;
  onSearch: () => void;
  onActivity: () => void;
}) {
  return (
    <div className="pd-launcher">
      <div className="pd-launcher-actions">
        <button type="button" className="pd-btn pd-btn-outline" onClick={onSearch}><Search aria-hidden /> Search</button>
        <button type="button" className="pd-btn pd-btn-outline" onClick={onActivity}><Bell aria-hidden /> Notifications</button>
      </div>
      <nav className="pd-launcher-grid" aria-label="All workspace modules">
        {[...NAV].sort((a, b) => Number(b.to === "/dashboard") - Number(a.to === "/dashboard")).map((item) => {
          const Icon = item.icon;
          const label = item.to === "/dashboard" ? "Overview" : item.label;
          return (
            <Link key={item.to} href={item.to} onClick={onNavigate} aria-current={isActive(path, item.to) ? "page" : undefined} className="pd-launcher-item">
              <span className="pd-launcher-icon"><Icon size={21} strokeWidth={1.7} aria-hidden /></span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <InstallDreamForge />
    </div>
  );
}
