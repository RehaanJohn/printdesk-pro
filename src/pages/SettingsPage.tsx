import { useEffect, useState } from "react";
import { Bell, Users, Info } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { CURRENT_USER } from "@/lib/types";

const COLLABORATORS = [
  { name: "Studio Operator", role: "Owner", initials: "SO" },
  { name: "Ravi K.", role: "Print floor", initials: "RK" },
  { name: "Meera S.", role: "Design", initials: "MS" },
];

const NOTIF_KEY = "printdesk:notifications";

export function SettingsPage() {
  const [notifs, setNotifs] = useState(true);

  useEffect(() => {
    const v = localStorage.getItem(NOTIF_KEY);
    if (v !== null) setNotifs(v === "true");
  }, []);

  const toggle = () => {
    const next = !notifs;
    setNotifs(next);
    localStorage.setItem(NOTIF_KEY, String(next));
  };

  return (
    <AppShell>
      <PageHeader
        title="Settings"
        subtitle="Workspace preferences and team."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pd-card p-5">
          <div className="flex items-center gap-2 mb-4 text-sm font-semibold">
            <Users className="size-4 text-primary" />
            Collaborators
          </div>
          <ul className="divide-y divide-border">
            {COLLABORATORS.map((c) => (
              <li
                key={c.name}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="size-9 rounded-full bg-primary/15 text-primary grid place-items-center font-mono text-sm">
                  {c.initials}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.role}</div>
                </div>
                {c.name === CURRENT_USER.name && (
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-success/15 text-success">
                    you
                  </span>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-3 text-xs text-muted-foreground">
            Auth & invitations coming soon.
          </div>
        </div>

        <div className="space-y-6">
          <div className="pd-card p-5">
            <div className="flex items-center gap-2 mb-4 text-sm font-semibold">
              <Bell className="size-4 text-primary" />
              Notifications
            </div>
            <label className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm">Realtime order alerts</div>
                <div className="text-xs text-muted-foreground">
                  Toast when new orders arrive.
                </div>
              </div>
              <button
                onClick={toggle}
                className={[
                  "relative w-11 h-6 rounded-full transition-colors",
                  notifs ? "bg-primary" : "bg-muted",
                ].join(" ")}
                aria-pressed={notifs}
              >
                <span
                  className={[
                    "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
                    notifs ? "translate-x-5" : "translate-x-0.5",
                  ].join(" ")}
                />
              </button>
            </label>
          </div>

          <div className="pd-card p-5">
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
              <Info className="size-4 text-primary" />
              About
            </div>
            <div className="text-sm text-muted-foreground leading-relaxed">
              <span className="text-foreground font-medium">PrintDesk</span> —
              an industrial control panel for 3D printing studios. Built in
              Chennai for daily print-floor ops, pricing, and content.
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
