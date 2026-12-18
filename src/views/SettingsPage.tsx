"use client";

import { useEffect, useState } from "react";
import { Info, Keyboard, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/AuthProvider";
import { api } from "@/lib/batsy";
import { PageHeader } from "@/components/layout/PageHeader";
import { NAV } from "@/components/layout/nav";
import { InstallDreamForge } from "@/components/layout/InstallDreamForge";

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
      <div className="flex items-center gap-2 pb-3 border-b border-border pd-panel-title"><Users className="size-4 text-primary" />Staff access</div>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Add the Tailscale login (usually their email). They must also be on your tailnet. Staff can quote and make orders; only you can print or see money.
      </p>
      <ul className="divide-y divide-border text-sm">
        {rows.map((r) => (
          <li key={r.login} className="py-2.5 flex items-center justify-between gap-3">
            <span className="min-w-0"><span className="font-medium">{r.name}</span> <span className="font-mono text-xs text-muted-foreground break-all ml-1">{r.login}</span></span>
            <span className="flex items-center gap-2.5 shrink-0">
              <span className="font-display uppercase tracking-[0.12em] text-[10px] px-2 py-0.5 rounded-xs border border-line bg-raised text-primary font-semibold">{r.role}</span>
              {r.role !== "admin" && (
                <button disabled={busy} onClick={() => send({ action: "remove", login: r.login }, `${r.name} removed`)} className="text-xs text-rose-400 hover:underline cursor-pointer">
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
        <input value={login} onChange={(e) => setLogin(e.target.value)} placeholder="login, e.g. name@gmail.com" className="pd-input" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="pd-input" />
        <button disabled={busy || !login.trim()} className="pd-btn pd-btn-primary">Add as staff</button>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const { isAdmin, me } = useAuth();

  return (
    <>
      <PageHeader title="Settings" subtitle="Your profile, workspace permissions and keyboard shortcuts." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <div className="pd-card p-5">
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-border pd-panel-title">
              <Keyboard className="size-4 text-primary" />
              Keyboard
            </div>
            <ul className="divide-y divide-border text-sm">
              <li className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">Jump to a page or ask Batsy</span>
                <span className="flex items-center gap-1"><span className="pd-kbd">⌘</span><span className="pd-kbd">K</span><span className="text-muted-foreground text-xs px-1">or</span><span className="pd-kbd">/</span></span>
              </li>
              {NAV.map((n) => (
                <li key={n.to} className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2.5 text-muted-foreground"><n.icon className="size-4 text-brass" />{n.label}</span>
                  <span className="flex gap-1"><span className="pd-kbd">G</span><span className="pd-kbd">{n.key.toUpperCase()}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-5">
          <InstallDreamForge />
          {me && (
            <section className="pd-card pd-reticle" aria-labelledby="profile-heading">
              <header className="pd-section-header border-t-2 border-t-primary"><h2 id="profile-heading" className="pd-section-title">Your profile</h2></header>
              <dl className="pd-inspection-fields m-4">
                <div><dt>Name</dt><dd>{me.name || me.login}</dd></div>
                <div><dt>Permission</dt><dd className="text-primary">{isAdmin ? "Administrator" : "Staff"}</dd></div>
                <div className="col-span-2"><dt>Tailscale login</dt><dd className="font-mono text-xs">{me.login}</dd></div>
              </dl>
            </section>
          )}
          {isAdmin && <StaffCard />}
          <div className="pd-card p-5">
            <div className="flex items-center gap-2 pb-3 mb-3 border-b border-border pd-panel-title">
              <Info className="size-4 text-primary" />
              About
            </div>
            <div className="text-sm text-muted-foreground leading-relaxed">
              <span className="text-foreground font-medium">DreamForge</span> — an industrial control
              panel for 3D printing studios. Built in Chennai for daily print-floor ops, pricing,
              and content.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
