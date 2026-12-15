// DreamForge offline cache, in the browser. When the workstation (or the network to it) is down, the pages you've
// opened and the last data they showed still come up, read-only. The workstation's own cache (db-gateway.mjs)
// covers Supabase being down; this covers the workstation being down.
const SHELL = "df-shell-v1";
const DATA = "df-data-v1";
const FILES = "df-files-v1";
const OFFLINE_PAGE = "/pwa/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll([OFFLINE_PAGE, "/pwa/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (e) => {
  const keep = [SHELL, DATA, FILES];
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => /^df-(shell|data|files)-v\d+$/.test(k) && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// A request's cache key: GETs by URL, plus the headers that change PostgREST's answer.
function keyOf(req) {
  const u = new URL(req.url);
  for (const h of ["accept", "range", "prefer"]) {
    const v = req.headers.get(h);
    if (v) u.searchParams.set(`__${h}`, v);
  }
  return u.toString();
}

async function networkFirst(req, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  const key = keyOf(req);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, no) => setTimeout(() => no(new Error("slow")), timeoutMs)),
    ]);
    if (res.ok) cache.put(key, res.clone());
    else if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
    return res;
  } catch (err) {
    const hit = await cache.match(key);
    if (hit) return hit;
    if (req.mode === "navigate") {
      const offline = await cache.match(OFFLINE_PAGE);
      if (offline) return offline;
    }
    throw err;
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const fresh = fetch(req).then((res) => {
    if (res.ok || res.type === "opaque") cache.put(req, res.clone());
    return res;
  });
  return hit || fresh;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return; // writes go to the workstation, which queues them if Supabase is down
  const u = new URL(req.url);

  if (u.origin === self.location.origin || /^\/api\/(db|batsy)\//.test(u.pathname)) { // (the Vercel copy calls the workstation cross-origin)
    if (u.pathname === "/api/db/changes" || u.pathname.startsWith("/_next/webpack-hmr")) return; // live streams
    if (u.pathname.startsWith("/_next/static/")) return e.respondWith(cacheFirst(req, SHELL)); // content-hashed
    if (u.pathname.startsWith("/api/db/storage/")) return e.respondWith(staleWhileRevalidate(req, FILES));
    if (u.pathname.startsWith("/api/db/") || u.pathname.startsWith("/api/batsy/")) {
      return e.respondWith(networkFirst(req, DATA, 15000));
    }
    if (req.mode === "navigate") return e.respondWith(networkFirst(req, SHELL, 8000));
    if (/\.(png|jpe?g|webp|svg|ico|woff2?|css|js)$/.test(u.pathname)) return e.respondWith(staleWhileRevalidate(req, SHELL));
    return;
  }
  // product pictures straight from Supabase storage, and fonts
  if (u.pathname.includes("/storage/v1/object/") || u.hostname.endsWith("fonts.gstatic.com") || u.hostname.endsWith("fonts.googleapis.com")) {
    return e.respondWith(staleWhileRevalidate(req, FILES));
  }
});
