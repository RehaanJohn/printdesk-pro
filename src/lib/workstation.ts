// Where the workstation (Batsy + the database gateway) is, from this page's point of view.
//
//  - Opened ON the workstation (localhost, its Tailscale IP, its *.ts.net name): same origin, nothing to configure.
//  - Opened from the Vercel copy: the browser calls the workstation over Tailscale HTTPS (`tailscale serve`). The address
//    comes from NEXT_PUBLIC_WORKSTATION_URL (set in Vercel) or, per browser, from what's typed on the "not reachable"
//    screen. Only browsers that are on your tailnet can reach it, and Batsy identifies them there: that is the IP check.
const KEY = "df.workstation";

function onWorkstation(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || /^100\./.test(host) || host.endsWith(".ts.net") || host === "workstation";
}

export function configuredBase(): string {
  if (typeof window === "undefined") return "";
  let saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch { /* storage blocked */ }
  return (saved || process.env.NEXT_PUBLIC_WORKSTATION_URL || "").trim().replace(/\/+$/, "");
}

/** "" = same origin (we're on the workstation); otherwise its https address. */
export function workstationBase(): string {
  if (typeof window === "undefined") return "";
  const base = configuredBase();
  if (!base || window.location.origin === base || onWorkstation(window.location.hostname)) return "";
  return base;
}

/** True when this page is NOT served by the workstation (so it must reach it over the tailnet). */
export function isRemoteCopy(): boolean {
  return typeof window !== "undefined" && !onWorkstation(window.location.hostname);
}

export function setWorkstationBase(url: string): void {
  const v = url.trim().replace(/\/+$/, "");
  if (v && !/^https:\/\/[^\s/]+$/i.test(v)) throw new Error("Use the https address from `tailscale serve`, like https://workstation.your-tailnet.ts.net");
  if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY);
}

/** A path on the workstation (/api/batsy/..., /api/db/...) as this page should request it. */
export function wsUrl(path: string): string {
  return `${workstationBase()}${path}`;
}
