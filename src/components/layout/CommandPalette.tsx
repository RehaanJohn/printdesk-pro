"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Brain, CornerDownLeft, Search } from "lucide-react";
import { NAV } from "./nav";

interface Cmd {
  id: string;
  label: string;
  hint: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

/** ⌘K / Ctrl-K: jump to any page, or hand whatever you typed to Batsy. Keyboard first: ↑ ↓ Enter Esc. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      back.current = document.activeElement as HTMLElement | null;
      setQ("");
      setSel(0);
      requestAnimationFrame(() => input.current?.focus());
    } else {
      back.current?.focus?.();
    }
  }, [open]);

  const cmds = useMemo<Cmd[]>(() => {
    const go: Cmd[] = NAV.map((n) => ({
      id: n.to,
      label: n.label,
      hint: `G ${n.key.toUpperCase()}`,
      group: n.group,
      icon: n.icon,
      run: () => router.push(n.to),
    }));
    const needle = q.trim().toLowerCase();
    const hits = needle ? go.filter((c) => (c.label + " " + c.group).toLowerCase().includes(needle)) : go;
    if (needle) {
      hits.push({
        id: "ask",
        label: `Ask Batsy: “${q.trim()}”`,
        hint: "Enter",
        group: "Batsy",
        icon: Brain,
        run: () => router.push(`/brain?q=${encodeURIComponent(q.trim())}`),
      });
    }
    return hits;
  }, [q, router]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;

  const pick = (c?: Cmd) => {
    if (!c) return;
    onClose();
    c.run();
  };

  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" role="presentation">
      <div className="absolute inset-0 bg-black/70 pd-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to a page"
        className="relative w-full max-w-lg rounded-xl border border-line bg-popover shadow-[0_24px_80px_-12px_rgba(0,0,0,0.9)] overflow-hidden pd-pop-in"
        onKeyDown={(e) => {
          if (e.key === "Escape") { e.preventDefault(); onClose(); }
          else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(cmds.length - 1, s + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
          else if (e.key === "Enter") { e.preventDefault(); pick(cmds[sel]); }
          else if (e.key === "Tab") e.preventDefault(); // focus stays in the search field
        }}
      >
        <label className="flex items-center gap-3 px-4 h-14 border-b border-border">
          <Search className="size-4 text-muted-foreground shrink-0" />
          <span className="sr-only">Search pages or ask Batsy</span>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to a page, or ask Batsy…"
            className="flex-1 bg-transparent text-[15px] outline-none focus-visible:outline-none placeholder:text-muted-foreground"
            role="combobox"
            aria-expanded="true"
            aria-controls="pd-cmd-list"
            aria-activedescendant={cmds[sel] ? `pd-cmd-${sel}` : undefined}
          />
          <span className="pd-kbd">Esc</span>
        </label>
        <div ref={list} id="pd-cmd-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {cmds.map((c, i) => {
            const head = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            const Icon = c.icon;
            return (
              <div key={c.id}>
                {head && <div className="pd-eyebrow px-2.5 pt-3 pb-1.5">{head}</div>}
                <div
                  id={`pd-cmd-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={i === sel}
                  onMouseMove={() => setSel(i)}
                  onClick={() => pick(c)}
                  className={[
                    "flex items-center gap-3 px-2.5 h-10 rounded-md cursor-pointer text-sm",
                    i === sel ? "bg-raised text-foreground" : "text-muted-foreground",
                  ].join(" ")}
                >
                  <Icon className={`size-4 ${i === sel ? "text-primary" : ""}`} />
                  <span className="flex-1 truncate">{c.label}</span>
                  {i === sel ? <CornerDownLeft className="size-3.5 text-muted-foreground" /> : <span className="font-mono text-[11px] text-gray-500">{c.hint}</span>}
                </div>
              </div>
            );
          })}
          {cmds.length === 0 && <div className="px-3 py-6 text-sm text-muted-foreground text-center">Nothing matches.</div>}
        </div>
        <div className="flex items-center gap-4 px-4 h-10 border-t border-border text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="pd-kbd">↑</span><span className="pd-kbd">↓</span>move</span>
          <span className="flex items-center gap-1.5"><span className="pd-kbd">↵</span>open</span>
          <span className="flex items-center gap-1.5 ml-auto"><span className="pd-kbd">G</span>then a letter jumps anywhere</span>
        </div>
      </div>
    </div>
  );
}
