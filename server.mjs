// DreamForge / PrintDesk Pro on the workstation: the Next app, plus /api/batsy/* proxied to Batsy's shop API
// (the virtual slicer, the print queue, the printer, the business brain).
//
// Batsy knows who each visitor is from their tailnet address (tailscale whois). This server passes the visitor's
// REAL socket address (X-Shop-Client-IP: any such header from a browser is thrown away) and proves it's this site
// with the proxy key Batsy keeps in ~/.local/share/batsy/shop/proxy.key.
//
//   npm run dev                       development (hot reload)        npm run dev:next   plain `next dev`, no Batsy
//   npm run build && npm start        production
// /api/db/* is the site's database (db-gateway.mjs): Supabase through this server, with a local cache that keeps
// the data readable, and writable, when Supabase or the internet is down.
//
// Reachable from the Vercel copy of the site through `tailscale serve --bg --https=443 3000` (see BATSY.md): ALLOWED_ORIGINS
// (default https://printdesk-pro.vercel.app) are the websites whose browsers may call /api/db and /api/batsy.
//
// Env: SUPABASE_SERVICE_ROLE_KEY (.env.local, required: .env is committed), PORT (3000), HOST (0.0.0.0), BATSY_URL (http://127.0.0.1:8765), BATSY_SHOP_KEY (else read from the file)
import http from "node:http";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import next from "next";
import nextEnv from "@next/env";
import { clientKey, identityHeaders, corsHeaders } from "./edge.mjs";
import { importWebsiteModels } from "./website-import.mjs";

nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production"); // .env, before the gateway reads it
const gateway = await import("./db-gateway.mjs");

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
const batsy = new URL(process.env.BATSY_URL || "http://127.0.0.1:8765");
const keyFile = join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "batsy", "shop", "proxy.key");

function shopKey() {
  if (process.env.BATSY_SHOP_KEY) return process.env.BATSY_SHOP_KEY.trim();
  try {
    return readFileSync(keyFile, "utf8").trim();
  } catch {
    return "";
  }
}

// Who is asking: their Tailscale IP, or (through `tailscale serve`) their Tailscale login. See edge.mjs.
const clientIp = clientKey;

/** Who Batsy says this address is: { status, me }. Throws when Batsy can't be reached. */
function askBatsy(ip) {
  return new Promise((resolve, reject) => {
    const r = http.request(
      { hostname: batsy.hostname, port: batsy.port || 80, path: "/api/shop/me", headers: { "x-shop-proxy": shopKey(), ...identityHeaders(ip) } },
      (up) => {
        let b = "";
        up.on("data", (c) => (b += c));
        up.on("end", () => {
          let j = {};
          try { j = JSON.parse(b); } catch { /* not JSON */ }
          if (up.statusCode >= 500) return reject(new Error(`Batsy ${up.statusCode}`));
          resolve({ status: up.statusCode, me: j, body: b });
        });
      },
    );
    r.setTimeout(5000, () => r.destroy(new Error("Batsy took too long")));
    r.on("error", reject);
    r.end();
  });
}

/** /api/batsy/me, remembered: if Batsy is down the site still knows you (and keeps showing cached data). */
async function me(req, res) {
  const ip = clientIp(req);
  try {
    const r = await askBatsy(ip);
    gateway.rememberMe(ip, r.status === 200 ? r.me : null);
    res.writeHead(r.status, { "content-type": "application/json", "cache-control": "no-store" });
    return res.end(r.body);
  } catch (e) {
    const known = gateway.knownMe(ip);
    res.writeHead(known ? 200 : 502, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(known ? { ...known, offline: true } : { error: `Batsy isn't answering (${e.message}). Is it running on the workstation?` }));
  }
}

const websiteImports = new Map();

async function shopRequest(ip, path, body, contentType = "application/json") {
  const headers = { "x-shop-proxy": shopKey(), ...identityHeaders(ip) };
  if (body !== undefined) headers["content-type"] = contentType;
  const response = await fetch(new URL("/api/shop/" + path, batsy), {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : contentType === "application/json" ? JSON.stringify(body) : body,
    signal: AbortSignal.timeout(120000),
  });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error(result.error || `Slicer returned HTTP ${response.status}`);
  return result;
}

async function importWebsiteOrder(req, res) {
  const id = new URL(req.url, "http://local").searchParams.get("id")?.toLowerCase();
  req.resume();
  const reply = (status, body) => {
    res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify(body));
  };
  if (!id || !/^[a-f0-9-]{36}$/i.test(id)) return reply(400, { error: "Invalid order reference." });
  const ip = clientIp(req);
  try {
    const identity = await askBatsy(ip);
    if (identity.status !== 200) return reply(403, { error: "PrintDesk access required." });
    let pending = websiteImports.get(id);
    if (!pending) {
      pending = (async () => {
        const row = await gateway.readWebsiteOrder(id);
        if (!row) throw new Error("Order not found.");
        return importWebsiteModels(row, (path, body, contentType) => shopRequest(ip, path, body, contentType), gateway.readWebsiteModel);
      })().finally(() => websiteImports.delete(id));
      websiteImports.set(id, pending);
    }
    return reply(200, await pending);
  } catch (error) {
    return reply(502, { error: error.message || "Website model import failed. Try again." });
  }
}

function proxy(req, res) {
  const path = req.url.replace(/^\/api\/batsy/, "/api/shop");
  const headers = {};
  for (const h of ["content-type", "content-length", "accept-encoding"]) {
    if (req.headers[h]) headers[h] = req.headers[h];
  }
  headers["x-shop-proxy"] = shopKey();
  Object.assign(headers, identityHeaders(clientIp(req)));
  const up = http.request(
    { hostname: batsy.hostname, port: batsy.port || 80, path, method: req.method, headers },
    (r) => {
      const out = { ...r.headers };
      delete out["connection"];
      res.writeHead(r.statusCode || 502, out);
      r.pipe(res);
    },
  );
  up.setTimeout(10 * 60 * 1000); // the brain can take minutes when Claude is thinking
  up.on("timeout", () => up.destroy(new Error("Batsy took too long")));
  up.on("error", (e) => {
    if (res.headersSent) return res.end();
    res.writeHead(502, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: `Batsy isn't answering (${e.message}). Is it running on the workstation?` }));
  });
  req.pipe(up);
}

const app = next({ dev, hostname: host, port });
const handle = app.getRequestHandler();
await app.prepare();
http
  .createServer((req, res) => {
    delete req.headers["x-shop-client-ip"];
    delete req.headers["x-shop-client-login"];
    delete req.headers["x-shop-proxy"];
    if (req.url.startsWith("/api/db/") || req.url.startsWith("/api/batsy/")) {
      // The Vercel copy of the site calls this server from the visitor's browser (over Tailscale HTTPS): exact origins only.
      const cors = corsHeaders(req);
      if (cors) for (const [k, v] of Object.entries(cors)) res.setHeader(k, v);
      if (req.method === "OPTIONS") {
        res.writeHead(cors ? 204 : 403);
        return res.end();
      }
    }
    if (req.url.startsWith("/api/db/")) return gateway.handle(req, res, clientIp(req), askBatsy);
    if (req.method === "GET" && req.url.split("?")[0] === "/api/batsy/me") return me(req, res);
    if (req.method === "POST" && req.url.split("?")[0] === "/api/batsy/website-import") return importWebsiteOrder(req, res);
    if (req.url.startsWith("/api/batsy/")) return proxy(req, res);
    handle(req, res);
  })
  .listen(port, host, () => {
    gateway.start();
    console.log(`DreamForge on http://${host}:${port}  ->  Batsy ${batsy.origin}${shopKey() ? "" : "  (no proxy key yet: start Batsy once)"}`);
  });
