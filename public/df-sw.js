// DreamForge offline cache for the app shell and same-origin data.
// Requests from the hosted copy to the private workstation go directly from the page.
// The workstation gateway still provides its own offline Supabase fallback.
const SHELL = "df-shell-v2";
const DATA = "df-data-v2";
const FILES = "df-files-v2";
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
  const hit = await cache.match(key);
  let timer;
  try {
    // Only race a slow network against a usable offline response.
    // A cold load must be allowed to finish and return the server's actual status.
    const pending = fetch(req);
    const res = hit ? await Promise.race([
      pending,
      new Promise((resolve) => { timer = setTimeout(() => resolve(hit), timeoutMs); }),
    ]) : await pending;
    if (res === hit) return hit;
    if (res.ok) await cache.put(key, res.clone()).catch(() => {});
    if (res.status >= 500 && hit) return hit;
    return res;
  } catch {
    if (hit) return hit;
    if (req.mode === "navigate") {
      const offline = await cache.match(OFFLINE_PAGE);
      if (offline) return offline;
    }
    if (new URL(req.url).pathname.startsWith("/api/")) {
      return new Response(JSON.stringify({ message: "The workstation could not be reached. Try again when connected." }), {
        status: 503,
        headers: { "content-type": "application/json" },
      });
    }
    return Response.error();
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") await cache.put(req, res.clone()).catch(() => {});
  return res;
}

async function staleWhileRevalidate(req, cacheName, event) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const fresh = fetch(req).then(async (res) => {
    if (res.ok || res.type === "opaque") await cache.put(req, res.clone()).catch(() => {});
    return res;
  });
  if (hit) {
    event.waitUntil(fresh.catch(() => {}));
    return hit;
  }
  return fresh;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return; // writes go to the workstation, which queues them if Supabase is down
  const u = new URL(req.url);

  // Remote workstation calls must originate from the page so the browser can grant
  // Local Network Access to that document. The worker cannot request this permission.
  if (u.origin !== self.location.origin && /^\/api\/(db|batsy)\//.test(u.pathname)) return;

  if (u.origin === self.location.origin) {
    if (u.pathname === "/api/db/changes" || u.pathname.startsWith("/_next/webpack-hmr")) return; // live streams
    if (u.pathname.startsWith("/_next/static/")) return e.respondWith(cacheFirst(req, SHELL)); // content-hashed
    if (u.pathname.startsWith("/api/db/storage/")) return e.respondWith(staleWhileRevalidate(req, FILES, e));
    if (u.pathname.startsWith("/api/db/") || u.pathname.startsWith("/api/batsy/")) {
      return e.respondWith(networkFirst(req, DATA, 15000));
    }
    if (req.mode === "navigate") return e.respondWith(networkFirst(req, SHELL, 8000));
    if (/\.(png|jpe?g|webp|svg|ico|woff2?|css|js)$/.test(u.pathname)) return e.respondWith(staleWhileRevalidate(req, SHELL, e));
    return;
  }
  // product pictures straight from Supabase storage, and fonts
  if (u.pathname.includes("/storage/v1/object/") || u.hostname.endsWith("fonts.gstatic.com") || u.hostname.endsWith("fonts.googleapis.com")) {
    return e.respondWith(staleWhileRevalidate(req, FILES, e));
  }
});
