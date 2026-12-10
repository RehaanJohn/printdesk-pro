"use client";

import { useEffect, useState } from "react";
import { Info, Monitor, Moon, Sun, Palette, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/batsy";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useTheme } from "next-themes";

interface StaffRow { login: string; name: string; role: "admin" | "staff" }

/** Who can use the site: tailnet logins Batsy recognises. Admin only (Batsy refuses anyone else). New people are staff:
 *  they quote, make orders and watch the queue; they can't print, reorder, change prices or see costs. */
function StaffCard() {
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [login, setLogin] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => api<{ staff: StaffRow[] }>("staff").then((r) => setRows(r.staff)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);
  const send = async (body: Record<string, string>, done: string) => {
    setBusy(true);
    try {
      const r = await api<{ staff: StaffRow[] }>("staff", body);
      setRows(r.staff);
      toast.success(done);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Batsy refused that");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pd-card p-5 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold"><Users className="size-4 text-primary" />Staff access</div>
      <p className="text-xs text-muted-foreground">
        Add the Tailscale login (usually their email). They must also be on your tailnet. Staff can quote and make orders; only you can print or see money.
      </p>
      <ul className="divide-y divide-border/60 text-sm">
        {rows.map((r) => (
          <li key={r.login} className="py-2 flex items-center justify-between gap-3">
            <span className="min-w-0"><span className="font-medium">{r.name}</span> <span className="text-muted-foreground break-all">{r.login}</span></span>
            <span className="flex items-center gap-2 shrink-0">
              <span className="text-xs px-2 py-0.5 rounded-full border border-border">{r.role}</span>
              {r.role !== "admin" && (
                <button disabled={busy} onClick={() => send({ action: "remove", login: r.login }, `${r.name} removed`)} className="text-xs text-rose-400 hover:underline">
                  Remove
                </button>
              )}
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="py-2 text-xs text-muted-foreground">No staff yet.</li>}
      </ul>
      <form
        className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const l = login.trim().toLowerCase();
          if (!l) return;
          send({ login: l, name: name.trim() || l, role: "staff" }, `${name.trim() || l} can use the site as staff`).then(() => { setLogin(""); setName(""); });
        }}
      >
        <input value={login} onChange={(e) => setLogin(e.target.value)} placeholder="login, e.g. name@gmail.com" className="px-3 py-2 rounded-md border border-border bg-background text-sm" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="px-3 py-2 rounded-md border border-border bg-background text-sm" />
        <button disabled={busy || !login.trim()} className="px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm disabled:opacity-50">Add as staff</button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { isAdmin } = useAuth();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <AppShell>
      <PageHeader title="Settings" subtitle="Workspace preferences and appearance." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="pd-card p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Palette className="size-4 text-primary" />
              Appearance
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-sm">Theme preference</div>
                <div className="text-xs text-muted-foreground">
                  Choose how DreamForge looks to you.
                </div>
              </div>
              
              {mounted ? (
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setTheme("light")}
                    className={[
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all hover:bg-muted/50",
                      theme === "light" ? "border-primary bg-primary/5 text-primary" : "border-border/70 text-muted-foreground"
                    ].join(" ")}
                  >
                    <Sun className="size-5" />
                    <span className="text-xs font-medium">Light</span>
                  </button>
                  <button
                    onClick={() => setTheme("dark")}
                    className={[
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all hover:bg-muted/50",
                      theme === "dark" ? "border-primary bg-primary/5 text-primary" : "border-border/70 text-muted-foreground"
                    ].join(" ")}
                  >
                    <Moon className="size-5" />
                    <span className="text-xs font-medium">Dark</span>
                  </button>
                  <button
                    onClick={() => setTheme("system")}
                    className={[
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all hover:bg-muted/50",
                      theme === "system" ? "border-primary bg-primary/5 text-primary" : "border-border/70 text-muted-foreground"
                    ].join(" ")}
                  >
                    <Monitor className="size-5" />
                    <span className="text-xs font-medium">System</span>
                  </button>
                </div>
              ) : (
                <div className="h-[88px] rounded-xl border border-border/70 bg-muted/20 animate-pulse" />
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {isAdmin && <StaffCard />}
          <div className="pd-card p-5">
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
              <Info className="size-4 text-primary" />
              About
            </div>
            <div className="text-sm text-muted-foreground leading-relaxed">
              <span className="text-foreground font-medium">DreamForge</span> — an industrial control
              panel for 3D printing studios. Built in Chennai for daily print-floor ops, pricing,
              and content.
            </div>
            <div className="mt-3 font-mono text-[11px] text-muted-foreground">
              v0.1.0 · pre-auth build
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
