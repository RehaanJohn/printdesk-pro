"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PanelLeftClose, Pin } from "lucide-react";
import { NAV, isActive, type NavItem } from "./nav";
import type { Me } from "@/lib/batsy";

const groups = ["Business", "Production", "Content", "System"] as const;

type WorkspaceSidebarProps = {
  path: string;
  me: Me | null;
  pinned: boolean;
  open: boolean;
  onPreviewChange: (open: boolean) => void;
  onTogglePin: () => void;
  onDismiss: () => void;
};

export function WorkspaceSidebar({ path, me, pinned, open, onPreviewChange, onTogglePin, onDismiss }: WorkspaceSidebarProps) {
  const panel = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const name = me?.name || me?.login || "Operator";
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  function cancelClose() {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }

  function showPreview() {
    cancelClose();
    if (!pinned) onPreviewChange(true);
  }

  function scheduleClose() {
    cancelClose();
    if (!pinned) {
      closeTimer.current = setTimeout(() => {
        closeTimer.current = null;
        if (!panel.current?.contains(document.activeElement)) onPreviewChange(false);
      }, 140);
    }
  }

  useEffect(() => {
    cancelClose();
    return cancelClose;
  }, [pinned, path]);

  return (
    <>
      {!pinned && <div className="pd-sidebar-edge" aria-hidden onPointerEnter={(event) => { if (event.pointerType === "mouse") showPreview(); }} onPointerLeave={scheduleClose} />}
      <aside ref={panel} id="workspace-sidebar" aria-label="Workspace" className="pd-sidebar"
        data-open={open} data-pinned={pinned} aria-hidden={!open} inert={!open}
        onPointerEnter={cancelClose} onPointerLeave={scheduleClose}
        onFocus={cancelClose}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) scheduleClose(); }}
        onKeyDown={(event) => { if (event.key === "Escape" && !pinned) { event.stopPropagation(); cancelClose(); onDismiss(); } }}>
        <Link href="/dashboard" className="pd-brand" aria-label="DreamForge home">
          <span className="pd-brand-mark pd-official-mark" aria-hidden />
          <span className="pd-sidebar-copy"><strong>DreamForge</strong><small>Studio workspace</small></span>
        </Link>
        <nav aria-label="Module navigation" className="pd-sidebar-nav" onClick={(event) => {
          if (!pinned && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && (event.target as HTMLElement).closest("a")) onDismiss();
        }}>
          {groups.map((group) => (
            <div className="pd-nav-group" key={group}>
              <div className="pd-nav-label pd-sidebar-copy">{group}</div>
              {NAV.filter((item) => item.group === group).map((item) => <SidebarLink key={item.to} item={item} active={isActive(path, item.to)} />)}
            </div>
          ))}
        </nav>
        <div className="pd-sidebar-footer">
          <Link href="/settings" className="pd-profile" title={`${name} (${me?.role === "admin" ? "Admin" : "Staff"})`}>
            <span className="pd-avatar" aria-hidden>{initials}</span>
            <span className="pd-sidebar-copy"><strong>{name}</strong><small>{me?.role === "admin" ? "Administrator" : "Staff"}</small></span>
            <span className="sr-only">Profile and permissions</span>
          </Link>
          <button type="button" className="pd-sidebar-toggle" onClick={() => { cancelClose(); onTogglePin(); }}
            aria-label={pinned ? "Unpin sidebar" : "Pin sidebar"} title={pinned ? "Unpin sidebar" : "Pin sidebar"} aria-pressed={pinned}>
            {pinned ? <PanelLeftClose size={17} aria-hidden /> : <Pin size={17} aria-hidden />}
          </button>
        </div>
      </aside>
    </>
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
