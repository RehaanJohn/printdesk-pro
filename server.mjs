// DreamForge / PrintDesk Pro on the workstation: the Next app, plus /api/batsy/* proxied to Batsy's shop API
// (the virtual slicer, the print queue, the printer, the business brain).
//
// Batsy knows who each visitor is from their tailnet address (tailscale whois). This server passes the visitor's
// REAL socket address (X-Shop-Client-IP: any such header from a browser is thrown away) and proves it's this site
// with the proxy key Batsy keeps in ~/.local/share/batsy/shop/proxy.key.
//
//   npm run dev                       development (hot reload)        npm run dev:next   plain `next dev`, no Batsy
//   npm run build && npm start        production
// Env: PORT (3000), HOST (0.0.0.0), BATSY_URL (http://127.0.0.1:8765), BATSY_SHOP_KEY (else read from the file)
import http from "node:http";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import next from "next";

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

function clientIp(req) {
  let ip = req.socket.remoteAddress || "";
  if (ip.startsWith("::ffff:")) ip = ip.slice(7); // IPv4 over an IPv6 socket
  return ip;
}

function proxy(req, res) {
  const path = req.url.replace(/^\/api\/batsy/, "/api/shop");
  const headers = {};
  for (const h of ["content-type", "content-length", "accept-encoding"]) {
    if (req.headers[h]) headers[h] = req.headers[h];
  }
  headers["x-shop-proxy"] = shopKey();
  headers["x-shop-client-ip"] = clientIp(req);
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
    delete req.headers["x-shop-proxy"];
    if (req.url.startsWith("/api/batsy/")) return proxy(req, res);
    handle(req, res);
  })
  .listen(port, host, () => {
    console.log(`DreamForge on http://${host}:${port}  ->  Batsy ${batsy.origin}${shopKey() ? "" : "  (no proxy key yet: start Batsy once)"}`);
  });
