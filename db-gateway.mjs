// The site's database, through the workstation. Browsers never talk to Supabase and never hold a key: they call
// /api/db/* on this server, which checks who they are (Batsy, by Tailscale address), then talks to Supabase with
// the service-role key from .env.local (SUPABASE_SERVICE_ROLE_KEY).
//
// Everything is cached in SQLite (~/.local/share/dreamforge/db.sqlite) so the site keeps working when Supabase,
// the internet or Batsy is down:
//   mirror   a full local copy of every table, refreshed every few minutes and kept live by Supabase Realtime.
//            When Supabase can't be reached, reads are answered from it (PostgREST filters, order, limit, single).
//   answers  every successful read, by exact URL: the fallback for queries the mirror can't evaluate.
//   outbox   writes made while Supabase is down are applied to the mirror at once (so everyone sees them),
//            then replayed to Supabase in order when it's back. Rejected ones go to `dead` (see /api/db/_status).
//   files    storage objects (product pictures) fetched through here.
//   people   who each address is, so a Batsy restart doesn't lock the team out.
// Changes go out to browsers as server-sent events on /api/db/changes (the same shape Supabase Realtime sends).
import { gunzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const LIVE = ["orders", "dreamforge_products"]; // the tables in the supabase_realtime publication: Supabase sends their changes
const TABLES = [...LIVE, "pricing_rates", "social_posts", "trending_models", "website_feedback"];
const UPSTREAM_TIMEOUT = 6000; // a read waits this long for Supabase before the cache answers
const DOWN_FOR = 15000; // after a failure, skip Supabase this long (no 6 s wait on every click)
const MIRROR_EVERY = 5 * 60 * 1000;
const REPLAY_EVERY = 10000;
const WHO_FRESH = 60 * 1000;
const WHO_OFFLINE_MAX = 30 * 24 * 3600 * 1000; // Batsy down: trust a known address this long
const MAX_FILE = 25 * 1024 * 1024;
const MAX_BODY = 60 * 1024 * 1024;

const dir = join(process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"), "dreamforge");
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(process.env.DREAMFORGE_DB || join(dir, "db.sqlite"));
db.exec(`
  PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;
  CREATE TABLE IF NOT EXISTS rows (tbl TEXT, id TEXT, data TEXT, PRIMARY KEY (tbl, id));
  CREATE TABLE IF NOT EXISTS mirrored (tbl TEXT PRIMARY KEY, t INTEGER, n INTEGER);
  CREATE TABLE IF NOT EXISTS answers (key TEXT PRIMARY KEY, tbl TEXT, status INTEGER, headers TEXT, body BLOB, t INTEGER);
  CREATE TABLE IF NOT EXISTS outbox (seq INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, who TEXT, tbl TEXT, method TEXT,
                                     path TEXT, headers TEXT, body BLOB, tries INTEGER DEFAULT 0, error TEXT);
  CREATE TABLE IF NOT EXISTS dead (seq INTEGER PRIMARY KEY, t INTEGER, who TEXT, tbl TEXT, method TEXT, path TEXT,
                                   headers TEXT, body BLOB, status INTEGER, error TEXT, died INTEGER);
  CREATE TABLE IF NOT EXISTS files (key TEXT PRIMARY KEY, status INTEGER, headers TEXT, body BLOB, t INTEGER);
  CREATE TABLE IF NOT EXISTS people (ip TEXT PRIMARY KEY, me TEXT, t INTEGER);
`);
const q = (sql) => db.prepare(sql);
const sql = {
  rowsOf: q("SELECT data FROM rows WHERE tbl = ?"),
  putRow: q("INSERT OR REPLACE INTO rows (tbl, id, data) VALUES (?, ?, ?)"),
  delRow: q("DELETE FROM rows WHERE tbl = ? AND id = ?"),
  clearTbl: q("DELETE FROM rows WHERE tbl = ?"),
  mirrored: q("INSERT OR REPLACE INTO mirrored (tbl, t, n) VALUES (?, ?, ?)"),
  mirrorInfo: q("SELECT * FROM mirrored"),
  getAnswer: q("SELECT * FROM answers WHERE key = ?"),
  putAnswer: q("INSERT OR REPLACE INTO answers (key, tbl, status, headers, body, t) VALUES (?, ?, ?, ?, ?, ?)"),
  queue: q("INSERT INTO outbox (t, who, tbl, method, path, headers, body) VALUES (?, ?, ?, ?, ?, ?, ?)"),
  nextOut: q("SELECT * FROM outbox ORDER BY seq LIMIT 1"),
  outCount: q("SELECT COUNT(*) AS n FROM outbox"),
  outFor: q("SELECT COUNT(*) AS n FROM outbox WHERE tbl = ?"),
  outAll: q("SELECT seq, t, who, tbl, method, path, tries, error FROM outbox ORDER BY seq"),
  doneOut: q("DELETE FROM outbox WHERE seq = ?"),
  failOut: q("UPDATE outbox SET tries = tries + 1, error = ? WHERE seq = ?"),
  bury: q(`INSERT OR REPLACE INTO dead (seq, t, who, tbl, method, path, headers, body, status, error, died)
           SELECT seq, t, who, tbl, method, path, headers, body, ?, ?, ? FROM outbox WHERE seq = ?`),
  deadAll: q("SELECT seq, t, who, tbl, method, path, status, error, died FROM dead ORDER BY seq DESC LIMIT 50"),
  getFile: q("SELECT * FROM files WHERE key = ?"),
  putFile: q("INSERT OR REPLACE INTO files (key, status, headers, body, t) VALUES (?, ?, ?, ?, ?)"),
  getWho: q("SELECT * FROM people WHERE ip = ?"),
  putWho: q("INSERT OR REPLACE INTO people (ip, me, t) VALUES (?, ?, ?)"),
  delWho: q("DELETE FROM people WHERE ip = ?"),
  counts: q("SELECT (SELECT COUNT(*) FROM rows) AS rows, (SELECT COUNT(*) FROM answers) AS answers, (SELECT COUNT(*) FROM files) AS files, (SELECT COUNT(*) FROM dead) AS dead"),
};
function tx(fn) {
  db.exec("BEGIN");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

// ---- Supabase --------------------------------------------------------------------------------------------------
const SUPA = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
export const configured = !!(SUPA && KEY);
let downUntil = 0;
let lastError = "";
const isDown = () => Date.now() < downUntil;
function markDown(e) {
  downUntil = Date.now() + DOWN_FOR;
  lastError = String(e?.message || e);
}

async function upstream(path, { method = "GET", headers = {}, body } = {}, timeout = UPSTREAM_TIMEOUT) {
  if (!configured) throw new Error("SUPABASE_SERVICE_ROLE_KEY isn't set in .env.local");
  const r = await fetch(SUPA + path, {
    method,
    headers: { ...headers, apikey: KEY, authorization: `Bearer ${KEY}` },
    body: body && body.length ? body : undefined,
    signal: AbortSignal.timeout(timeout),
  });
  const buf = Buffer.from(await r.arrayBuffer());
  if (r.status >= 500) throw Object.assign(new Error(`Supabase ${r.status}`), { status: r.status, buf, r });
  downUntil = 0;
  lastError = "";
  return { status: r.status, headers: r.headers, body: buf };
}

const PASS = ["accept", "content-type", "prefer", "range", "range-unit", "accept-profile", "content-profile", "x-upsert", "cache-control"];
const KEEP_BACK = ["content-type", "content-range", "preference-applied", "location", "etag", "last-modified", "cache-control"];
const pick = (h, names) => {
  const o = {};
  for (const n of names) {
    const v = typeof h.get === "function" ? h.get(n) : h[n];
    if (v) o[n] = v;
  }
  return o;
};

// ---- the mirror ------------------------------------------------------------------------------------------------
const rowId = (r) => (r && r.id != null ? String(r.id) : JSON.stringify(r));
const rowsOf = (t) => sql.rowsOf.all(t).map((x) => JSON.parse(x.data));

async function mirror(t) {
  if (sql.outFor.get(t).n) return; // local changes still waiting: don't overwrite them with Supabase's older copy
  const all = [];
  for (let from = 0; ; from += 1000) {
    const r = await upstream(`/rest/v1/${t}?select=*`, { headers: { range: `${from}-${from + 999}`, "range-unit": "items" } }, 30000);
    if (r.status >= 400) throw new Error(`${t}: ${r.body.toString().slice(0, 200)}`);
    const page = JSON.parse(r.body.toString() || "[]");
    all.push(...page);
    if (page.length < 1000) break;
  }
  tx(() => {
    sql.clearTbl.run(t);
    for (const row of all) sql.putRow.run(t, rowId(row), JSON.stringify(row));
    sql.mirrored.run(t, Date.now(), all.length);
  });
}
async function mirrorAll() {
  for (const t of TABLES) {
    try {
      await mirror(t);
    } catch (e) {
      if (/Supabase 5|fetch failed|timeout|abort/i.test(String(e))) {
        markDown(e);
        return;
      }
      console.warn(`[db] mirror ${t}: ${e.message}`); // e.g. a table that doesn't exist: skip it
    }
  }
}
const soon = new Map();
function remirror(t) {
  clearTimeout(soon.get(t));
  soon.set(t, setTimeout(() => mirror(t).catch(() => {}), 1500));
}

// PostgREST, the small part the site uses, evaluated over the mirror. Returns null when it can't answer exactly.
const OPS = new Set(["eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "in", "is"]);
function parseFilter(raw) {
  let v = raw, not = false;
  if (v.startsWith("not.")) (not = true), (v = v.slice(4));
  const dot = v.indexOf(".");
  const op = v.slice(0, dot);
  if (dot < 0 || !OPS.has(op)) return null;
  return { op, val: v.slice(dot + 1), not };
}
const num = (x) => (x !== "" && x != null && !isNaN(Number(x)) ? Number(x) : null);
function cmp(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  const na = num(a), nb = num(b);
  if (na != null && nb != null) return na - nb;
  return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
}
const likeRe = (p, flags) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/[*%]/g, ".*") + "$", flags);
function test(row, col, f) {
  const x = row[col];
  const s = x == null ? null : typeof x === "object" ? JSON.stringify(x) : String(x);
  let ok;
  switch (f.op) {
    case "eq": ok = s === f.val || (num(s) != null && num(s) === num(f.val)); break;
    case "neq": ok = s != null && !(s === f.val || (num(s) != null && num(s) === num(f.val))); break;
    case "gt": ok = s != null && cmp(x, f.val) > 0; break;
    case "gte": ok = s != null && cmp(x, f.val) >= 0; break;
    case "lt": ok = s != null && cmp(x, f.val) < 0; break;
    case "lte": ok = s != null && cmp(x, f.val) <= 0; break;
    case "like": ok = s != null && likeRe(f.val).test(s); break;
    case "ilike": ok = s != null && likeRe(f.val, "i").test(s); break;
    case "in": {
      const list = f.val.replace(/^\(|\)$/g, "").split(",").map((v) => v.replace(/^"|"$/g, ""));
      ok = s != null && list.some((v) => v === s || (num(s) != null && num(s) === num(v)));
      break;
    }
    case "is": ok = f.val === "null" ? x == null : f.val === "true" ? x === true : f.val === "false" ? x === false : false; break;
  }
  return f.not ? !ok : ok;
}
const META = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
function filtersOf(params) {
  const fs = [];
  for (const [k, v] of params) {
    if (META.has(k)) continue;
    if (k === "or" || k === "and" || k.includes(".")) return null; // logic trees, JSON paths: not ours to guess
    const f = parseFilter(v);
    if (!f) return null;
    fs.push([k, f]);
  }
  return fs;
}
function match(rows, params) {
  const fs = filtersOf(params);
  return fs && rows.filter((r) => fs.every(([c, f]) => test(r, c, f)));
}
function project(rows, select) {
  if (!select || select === "*") return rows;
  if (/[()!:]/.test(select)) return null; // embedded resources, renames, casts
  const cols = select.split(",").map((c) => c.trim());
  if (cols.includes("*")) return rows;
  return rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c] ?? null])));
}

function fromMirror(t, url, headers) {
  if (!TABLES.includes(t) || !sql.mirrorInfo.all().some((m) => m.tbl === t)) return null;
  const p = url.searchParams;
  let rows = match(rowsOf(t), p);
  if (!rows) return null;
  const order = p.get("order");
  if (order) {
    const keys = order.split(",").map((o) => {
      const [c, ...mods] = o.split(".");
      return { c, desc: mods.includes("desc"), nf: mods.includes("nullsfirst") || (mods.includes("desc") && !mods.includes("nullslast")) };
    });
    rows = rows.slice().sort((a, b) => {
      for (const k of keys) {
        const an = a[k.c] == null, bn = b[k.c] == null;
        if (an !== bn) return an ? (k.nf ? -1 : 1) : k.nf ? 1 : -1;
        const d = cmp(a[k.c], b[k.c]);
        if (d) return k.desc ? -d : d;
      }
      return 0;
    });
  }
  const total = rows.length;
  let from = Number(p.get("offset") || 0), to = p.has("limit") ? from + Number(p.get("limit")) - 1 : total - 1;
  const range = /^(\d+)-(\d*)$/.exec(headers.range || "");
  if (range) (from = Number(range[1])), (to = range[2] ? Math.min(to, Number(range[2])) : to);
  rows = rows.slice(from, to + 1);
  rows = project(rows, p.get("select"));
  if (!rows) return null;
  const exact = /count=(exact|planned|estimated)/.test(headers.prefer || "");
  const out = {
    "content-type": "application/json; charset=utf-8",
    "content-range": `${rows.length ? `${from}-${from + rows.length - 1}` : "*"}/${exact ? total : "*"}`,
  };
  if (/vnd\.pgrst\.object/.test(headers.accept || "")) {
    if (rows.length !== 1)
      return { status: 406, headers: out, body: JSON.stringify({ code: "PGRST116", details: `The result contains ${rows.length} rows`, hint: null, message: "JSON object requested, multiple (or no) rows returned" }) };
    return { status: 200, headers: out, body: JSON.stringify(rows[0]) };
  }
  return { status: 200, headers: out, body: JSON.stringify(rows) };
}

// A write, applied to the mirror (when Supabase is down, before it's replayed). Returns the affected rows.
function applyLocal(t, method, url, headers, body) {
  if (!TABLES.includes(t)) return null;
  const now = new Date().toISOString();
  if (method === "POST") {
    const input = JSON.parse(body.toString() || "[]");
    const list = Array.isArray(input) ? input : [input];
    const upsert = /resolution=merge-duplicates/.test(headers.prefer || "");
    return tx(() =>
      list.map((r) => {
        const old = upsert && r.id != null ? sql.rowsOf.all(t).map((x) => JSON.parse(x.data)).find((x) => String(x.id) === String(r.id)) : null;
        const row = { ...(old || { created_at: now }), ...r, updated_at: now };
        sql.putRow.run(t, rowId(row), JSON.stringify(row));
        return row;
      }),
    );
  }
  const hit = match(rowsOf(t), url.searchParams) || [];
  if (method === "PATCH") {
    const patch = JSON.parse(body.toString() || "{}");
    return tx(() =>
      hit.map((r) => {
        const row = { ...r, ...patch, updated_at: patch.updated_at || now };
        sql.putRow.run(t, rowId(row), JSON.stringify(row));
        return row;
      }),
    );
  }
  if (method === "DELETE") return tx(() => hit.map((r) => (sql.delRow.run(t, rowId(r)), r)));
  return null;
}

// ---- live changes to browsers ------------------------------------------------------------------------------------
const listeners = new Set();
function emit(table, eventType, row, old) {
  const msg = `data: ${JSON.stringify({ table, eventType, new: row || {}, old: old || {} })}\n\n`;
  for (const res of listeners) res.write(msg);
}
let realtime;
function listen() {
  if (!configured) return;
  realtime = createClient(SUPA, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  for (const t of LIVE) {
    // One channel per table: Supabase refuses a whole channel if any table on it can't be listened to.
    const ch = realtime.channel(`dreamforge-gateway-${t}`);
    ch.on("postgres_changes", { event: "*", schema: "public", table: t }, (p) => {
      if (!sql.outFor.get(t).n) {
        // keep the mirror live (unless local writes are still queued for this table)
        if (p.eventType === "DELETE") sql.delRow.run(t, rowId(p.old));
        else sql.putRow.run(t, rowId(p.new), JSON.stringify(p.new));
      }
      emit(t, p.eventType, p.new, p.old);
    });
    ch.on("system", {}, (m) => {
      if (m.status === "error") console.warn(`[db] no live changes for ${t}: ${m.message}`);
    });
    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") remirror(t); // catch up on anything missed while disconnected
    });
  }
}

// ---- the outbox --------------------------------------------------------------------------------------------------
let replaying = false;
async function replay() {
  if (replaying || isDown()) return;
  replaying = true;
  try {
    for (let w; (w = sql.nextOut.get()); ) {
      try {
        const r = await upstream(w.path, { method: w.method, headers: JSON.parse(w.headers), body: w.body }, 20000);
        if (r.status >= 400 && r.status !== 409) {
          sql.bury.run(r.status, r.body.toString().slice(0, 2000), Date.now(), w.seq);
          console.warn(`[db] Supabase refused queued ${w.method} ${w.path}: ${r.body.toString().slice(0, 200)}`);
        }
        sql.doneOut.run(w.seq);
        if (!sql.outFor.get(w.tbl).n) remirror(w.tbl);
      } catch (e) {
        sql.failOut.run(String(e.message || e), w.seq);
        markDown(e);
        return;
      }
    }
  } finally {
    replaying = false;
  }
}

// ---- who's asking ------------------------------------------------------------------------------------------------
// Batsy decides (tailscale whois); this remembers its answers so a Batsy restart or crash doesn't lock anyone out.
export function rememberMe(ip, me) {
  if (me) sql.putWho.run(ip, JSON.stringify(me), Date.now());
  else sql.delWho.run(ip);
}
export function knownMe(ip, maxAge = WHO_OFFLINE_MAX) {
  const w = sql.getWho.get(ip);
  return w && Date.now() - w.t < maxAge ? JSON.parse(w.me) : null;
}
async function identify(ip, askBatsy) {
  const fresh = knownMe(ip, WHO_FRESH);
  if (fresh) return fresh;
  const r = await askBatsy(ip).catch(() => null);
  if (r && r.status === 200) return rememberMe(ip, r.me), r.me;
  if (r && r.status === 403) return rememberMe(ip, null), null;
  return knownMe(ip); // Batsy's down: trust who this address was
}

// ---- HTTP --------------------------------------------------------------------------------------------------------
function readBody(req) {
  return new Promise((resolve, reject) => {
    const parts = [];
    let n = 0;
    req.on("data", (c) => {
      n += c.length;
      if (n > MAX_BODY) reject(new Error("too big")), req.destroy();
      else parts.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(parts)));
    req.on("error", reject);
  });
}
function send(res, status, headers, body, how) {
  res.writeHead(status, { ...headers, "x-df-cache": how, "cache-control": "no-store" });
  res.end(body);
}
const json = (res, status, obj, how = "gateway") => send(res, status, { "content-type": "application/json" }, JSON.stringify(obj), how);
const offline = (res) =>
  json(res, 503, { code: "DF503", message: `The database is offline and this isn't cached yet (${lastError || "no connection"}).`, details: null, hint: null }, "miss");

async function rest(req, res, path, url, me) {
  const t = path.split("/")[3]?.split("?")[0] || "";
  const headers = pick(req.headers, PASS);
  const method = req.method;

  if (method === "GET" || method === "HEAD") {
    const key = `${path}|${headers.accept || ""}|${headers.range || ""}|${headers.prefer || ""}`;
    if (!isDown() && !sql.outFor.get(t).n) {
      try {
        const r = await upstream(path, { method, headers });
        const back = pick(r.headers, KEEP_BACK);
        if (r.status === 200 || r.status === 206) sql.putAnswer.run(key, t, r.status, JSON.stringify(back), r.body, Date.now());
        return send(res, r.status, back, r.body, "live");
      } catch (e) {
        markDown(e);
      }
    }
    const m = fromMirror(t, url, headers);
    if (m) return send(res, m.status, m.headers, method === "HEAD" ? "" : m.body, "mirror");
    const a = sql.getAnswer.get(key);
    if (a) return send(res, a.status, JSON.parse(a.headers), a.body, "stale");
    return offline(res);
  }

  const body = await readBody(req);
  const queueIt = () => {
    let b = body;
    if (method === "POST" && TABLES.includes(t)) {
      // give new rows their id now, so the copy everyone sees offline is the same row Supabase gets later
      const input = JSON.parse(b.toString() || "[]");
      const list = (Array.isArray(input) ? input : [input]).map((r) => (r.id == null ? { ...r, id: randomUUID() } : r));
      b = Buffer.from(JSON.stringify(Array.isArray(input) ? list : list[0]));
    }
    const rows = applyLocal(t, method, url, headers, b);
    if (rows == null) return offline(res);
    sql.queue.run(Date.now(), me?.login || "", t, method, path, JSON.stringify(headers), b);
    for (const r of rows) emit(t, method === "POST" ? "INSERT" : method === "PATCH" ? "UPDATE" : "DELETE", method === "DELETE" ? {} : r, r);
    const wantRows = /return=representation/.test(headers.prefer || "");
    if (!wantRows) return send(res, method === "POST" ? 201 : 204, {}, "", "queued");
    const one = /vnd\.pgrst\.object/.test(headers.accept || "");
    const projected = project(rows, url.searchParams.get("select")) || rows;
    return send(res, method === "POST" ? 201 : 200, { "content-type": "application/json; charset=utf-8" }, JSON.stringify(one ? projected[0] ?? null : projected), "queued");
  };
  if (isDown() || sql.outCount.get().n) return queueIt(); // keep writes in order behind ones already waiting
  try {
    const r = await upstream(path, { method, headers, body }, 15000);
    if (r.status < 400 && TABLES.includes(t)) remirror(t);
    return send(res, r.status, pick(r.headers, KEEP_BACK), r.body, "live");
  } catch (e) {
    markDown(e);
    return queueIt();
  }
}

async function storage(req, res, path) {
  const headers = pick(req.headers, PASS);
  if (req.method === "GET" || req.method === "HEAD") {
    const key = path;
    if (!isDown()) {
      try {
        const r = await upstream(path, { method: req.method, headers }, 20000);
        const back = pick(r.headers, KEEP_BACK);
        if (r.status === 200 && r.body.length <= MAX_FILE) sql.putFile.run(key, 200, JSON.stringify(back), r.body, Date.now());
        return send(res, r.status, back, r.body, "live");
      } catch (e) {
        markDown(e);
      }
    }
    const f = sql.getFile.get(key);
    return f ? send(res, f.status, JSON.parse(f.headers), f.body, "stale") : offline(res);
  }
  const body = await readBody(req); // uploads can't wait for Supabase: they need its answer (the file's place)
  try {
    const r = await upstream(path, { method: req.method, headers, body }, 120000);
    return send(res, r.status, pick(r.headers, KEEP_BACK), r.body, "live");
  } catch (e) {
    markDown(e);
    return json(res, 503, { statusCode: "503", error: "offline", message: "Supabase is offline: uploads need it. Try again when it's back." }, "miss");
  }
}

// Used by the authenticated website-order import on this workstation.
export async function readWebsiteOrder(id) {
  const result = await upstream(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=*`);
  if (result.status !== 200) throw new Error("Could not read the website order.");
  return JSON.parse(result.body.toString())[0] ?? null;
}

export async function readWebsiteModel(path) {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  const result = await upstream(`/storage/v1/object/authenticated/website-order-models/${encoded}`, {}, 120000);
  if (result.status !== 200 || !result.body.length) throw new Error("The uploaded website model could not be retrieved.");
  // The website packs models in the customer's browser (dreamforge/src/lib/packFile.ts): gzip, recognised by 1f 8b.
  if (result.body[0] === 0x1f && result.body[1] === 0x8b) return gunzipSync(result.body, { maxOutputLength: 500 * 1024 * 1024 });
  return result.body;
}

function status(res) {
  return json(res, 200, {
    configured,
    supabase: isDown() ? "down" : "up",
    last_error: lastError || null,
    tables: sql.mirrorInfo.all(),
    waiting: sql.outAll.all(),
    refused: sql.deadAll.all(),
    cached: sql.counts.get(),
  });
}

/** /api/db/* — `ip` is the visitor's real socket address, `askBatsy(ip)` → { status, me }. */
export async function handle(req, res, ip, askBatsy) {
  try {
    const me = await identify(ip, askBatsy);
    if (!me) return json(res, 403, { code: "DF403", message: "Batsy doesn't know you: open PrintDesk over Tailscale and ask the admin to add you." });
    const url = new URL(req.url.replace(/^\/api\/db/, ""), "http://x");
    const path = url.pathname + url.search;
    if (url.pathname === "/changes") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive", "x-accel-buffering": "no" });
      res.write(": hello\n\n");
      listeners.add(res);
      const ping = setInterval(() => res.write(": ping\n\n"), 25000);
      req.on("close", () => (clearInterval(ping), listeners.delete(res)));
      return;
    }
    if (url.pathname === "/_status") return status(res);
    if (!configured) return json(res, 500, { message: "Set SUPABASE_SERVICE_ROLE_KEY in .env.local on the workstation, then restart." });
    if (url.pathname.startsWith("/rest/v1/")) return await rest(req, res, path, url, me);
    if (url.pathname.startsWith("/storage/v1/")) return await storage(req, res, path);
    return json(res, 404, { message: "Not a database path." });
  } catch (e) {
    console.error("[db]", e);
    if (!res.headersSent) json(res, 500, { message: String(e.message || e) });
    else res.end();
  }
}

export function start() {
  if (!configured) {
    console.warn("[db] SUPABASE_SERVICE_ROLE_KEY isn't set: the site can't reach its database (cached data only).");
    return;
  }
  mirrorAll();
  listen();
  setInterval(mirrorAll, MIRROR_EVERY).unref();
  setInterval(replay, REPLAY_EVERY).unref();
  setInterval(() => {
    // after an outage, probe Supabase so queued writes go out and the mirror catches up without waiting for a click
    if (Date.now() >= downUntil && lastError) upstream("/rest/v1/", {}, 5000).then(() => (replay(), mirrorAll()), markDown);
  }, 20000).unref();
}
