// The edge of the workstation server: who is really asking, and which websites may call it from a browser.
//
// Two ways in, both private to the tailnet:
//   direct      http://workstation:3000 -> the socket's address IS the visitor's Tailscale IP (Batsy runs `tailscale whois`).
//   via serve   https://workstation.<tailnet>.ts.net (`tailscale serve`) -> the socket is loopback and Tailscale puts the
//               visitor's login in `Tailscale-User-Login`. Believed ONLY when the socket is loopback (a tailnet peer
//               connecting straight to :3000 can't forge it).
// A loopback request with neither a Tailscale login nor a local Host (localhost) came through some other proxy (Funnel,
// a tunnel): we can't vouch for who it is, so it is NOT treated as you at the workstation.

const LOOPBACK = new Set(["127.0.0.1", "::1"]);

export function socketIp(req) {
  let ip = req.socket?.remoteAddress || "";
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  return ip;
}

function hostIsLocal(req) {
  const h = String(req.headers?.host || "").toLowerCase().replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  return h === "localhost" || h === "127.0.0.1" || h === "::1";
}

/** A string that stands for the visitor: an IP, "login:<tailscale login>", or "proxied-unknown". */
export function clientKey(req) {
  const ip = socketIp(req);
  if (!LOOPBACK.has(ip)) return ip;
  const login = String(req.headers?.["tailscale-user-login"] || "").trim().toLowerCase();
  if (login) return `login:${login}`;
  return hostIsLocal(req) ? ip : "proxied-unknown";
}

/** The headers that tell Batsy who this is (Batsy trusts them only with the proxy key). */
export function identityHeaders(key) {
  return key.startsWith("login:") ? { "x-shop-client-login": key.slice(6) } : { "x-shop-client-ip": key };
}

export function allowedOrigins(env = process.env) {
  return (env.ALLOWED_ORIGINS ?? "https://printdesk-pro.vercel.app")
    .split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
}

/** CORS for a browser on another website (the Vercel copy). Exact origins only, never "*", never cookies. */
export function corsHeaders(req, allowed = allowedOrigins()) {
  const origin = req.headers?.origin;
  if (!origin || !allowed.includes(origin)) return null;
  const h = {
    "access-control-allow-origin": origin,
    "access-control-expose-headers": "content-range, content-type, x-df-source, x-df-stale",
    vary: "Origin",
  };
  if (req.method === "OPTIONS") {
    h["access-control-allow-methods"] = "GET, POST, PATCH, PUT, DELETE, OPTIONS";
    h["access-control-allow-headers"] = req.headers["access-control-request-headers"] || "content-type, authorization, apikey, prefer, range";
    h["access-control-max-age"] = "600";
    if (req.headers["access-control-request-private-network"]) h["access-control-allow-private-network"] = "true"; // Chrome: public site -> private address
  }
  return h;
}
