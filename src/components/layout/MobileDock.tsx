"use client";

import Link from "next/link";
import { Bell, Plus, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NAV, isActive } from "./nav";

const pages = [
  { name: "Daily work", routes: ["/dashboard", "/queue", "/orders", "/printer"] },
  { name: "Studio tools", routes: ["/slicer", "/pricing", "/cms", "/instagram"] },
  { name: "Workspace", routes: ["/brain", "/settings", "/feedback"] },
] as const;

const shortName: Record<string, string> = { "/dashboard": "Overview", "/orders": "New order", "/brain": "Batsy" };

export function MobileDock({ path, searchOpen, onSearch, onActivity }: {
  path: string;
  searchOpen: boolean;
  onSearch: () => void;
  onActivity: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const activePage = Math.max(0, pages.findIndex(({ routes }) => routes.some((route) => isActive(path, route))));
  const [visiblePage, setVisiblePage] = useState(activePage);

  useEffect(() => {
    const rail = track.current;
    if (!rail) return;
    const align = () => {
      rail.scrollTo({ left: rail.clientWidth * activePage, behavior: "instant" });
      setVisiblePage(activePage);
    };
    align();
    // The desktop sidebar can hide the rail until the viewport becomes touch-sized.
    let width = rail.clientWidth;
    const observer = new ResizeObserver(() => {
      const nextWidth = rail.clientWidth;
      if (!width && nextWidth) align();
      width = nextWidth;
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, [activePage, path]);

  function showPage(index: number) {
    const rail = track.current;
    if (!rail) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({ left: rail.clientWidth * index, behavior: reduceMotion ? "instant" : "smooth" });
  }

  return (
    <nav className="pd-mobile-dock" aria-label="Workspace dock">
      <div className="pd-dock-pages" aria-label="Dock pages">
        {pages.map(({ name }, index) => (
          <button key={name} type="button" aria-label={name} aria-controls="pd-dock-rail"
            aria-pressed={visiblePage === index} onClick={() => showPage(index)}>
            <span aria-hidden />
          </button>
        ))}
      </div>
      <div className="pd-dock-rail" id="pd-dock-rail" ref={track} onScroll={(event) => {
        const { scrollLeft, clientWidth } = event.currentTarget;
        if (clientWidth) setVisiblePage(Math.max(0, Math.min(pages.length - 1, Math.round(scrollLeft / clientWidth))));
      }}>
        {pages.map(({ name, routes }, page) => (
          <div className="pd-dock-page" key={name} role="group" aria-label={name}>
            {routes.map((route, index) => {
              const item = NAV.find((entry) => entry.to === route)!;
              const Icon = route === "/orders" ? Plus : item.icon;
              const label = shortName[route] ?? item.label;
              return (
                <Link key={route} href={route} className="pd-dock-item" style={{ gridColumn: index < 2 ? index + 1 : index + 2 }}
                  aria-current={isActive(path, route) ? "page" : undefined}>
                  <Icon size={19} strokeWidth={1.7} aria-hidden /><span>{label}</span>
                </Link>
              );
            })}
            {page === pages.length - 1 && (
              <button type="button" className="pd-dock-item col-start-5" onClick={onActivity} aria-haspopup="dialog" aria-label="Workstation notifications">
                <Bell size={19} strokeWidth={1.7} aria-hidden /><span>Activity</span>
              </button>
            )}
          </div>
        ))}
      </div>
      <button type="button" className="pd-dock-item pd-dock-find" aria-haspopup="dialog" aria-expanded={searchOpen} onClick={onSearch} aria-label="Find a page or record">
        <span className="pd-dock-find-icon"><Search size={19} strokeWidth={1.8} aria-hidden /></span><span>Find</span>
      </button>
    </nav>
  );
}
