// Talking to Batsy's shop API through this server's /api/batsy proxy (server.mjs, on the workstation).
// Batsy owns the printing side: model files, the virtual slicer, the print queue, every run's real cost and
// failures, and the business brain. It writes status, costs and failures back to the site's Supabase orders.
"use client";

import { wsUrl } from "./workstation";

export type Role = "admin" | "staff";
export interface Me { login: string; name: string; role: Role; device?: string }

export interface Options {
  material?: string; color?: string; process?: string; layer_height?: number; infill?: number; walls?: number;
  supports?: "auto" | "on" | "off"; brim?: "auto" | "on" | "off"; scale_pct?: number; orient?: "as_sent" | "auto";
  per_plate?: number; design_hours?: number; notes?: string;
}
export interface Estimate {
  size_mm?: [number, number, number]; volume_cm3?: number | null; grams_each?: number; hours_each?: number;
  fits?: boolean; fits_turned?: boolean; watertight?: boolean; warnings?: string[]; how?: string; error?: string;
}
export interface SliceInfo {
  time?: string; grams_each?: number; hours_each?: number; metres?: number; process?: string; decided?: string[];
  key?: string; layer_height?: number;
}
export interface CostLine {
  per_gram: number; material: number; machine: number; power: number; buffers: number; design: number;
  each: number; manufacturing: number; grams: number; hours: number; qty: number;
}
export interface Part {
  id: number; order_id: number; name: string; file_name: string; qty: number; options: Options;
  estimate?: Estimate; slice?: SliceInfo; slice_key?: string; status: string; error?: string | null;
  numbers: { grams: number; hours: number; how: string }; has_preview: boolean; cost?: CostLine;
}
export interface Job {
  id: number; part_id: number; order_id: number; position: number; status: string; copies: number;
  per_plate: number; done_copies: number; note?: string | null; part: string; options: Options;
  order_code: string; order_title: string; due?: string | null; customer: string; plate: number;
  plate_hours: number; plate_grams: number; left_hours: number; sliced: boolean; has_preview: boolean;
  starts_in_h?: number; part_status?: string;
}
export interface Quote {
  lines: CostLine[]; packaging: number; manufacturing: number; margin_pct: number; rush: boolean;
  discount: number; price: number; profit: number;
}
export interface Customer { id: number; name: string; phone?: string; email?: string; notes?: string }
export interface ShopOrder {
  id: number; code: string; title: string; kind: string; status: string; due?: string | null; notes?: string | null;
  price: number; price_override?: number | null; discount?: number; paid?: number; charge: number;
  created_by?: string; created: number; updated: number; external_id?: string | null;
  customer?: Customer | null; parts: Part[]; jobs: Job[]; quote?: Quote | null; spent?: number; lost?: number;
}
export interface Printer {
  connected: boolean; hotend: number | null; hotend_target: number; bed: number | null; bed_target: number;
  printing: boolean; paused: boolean; progress: number | null; job: string | null; started: number | null;
  remaining_s: number | null; done: boolean; streaming: boolean; uploading: number | null; error?: string | null;
}
export interface Run {
  id: number; job_id: number; order_id: number; plate_copies: number; started: number; ended?: number | null;
  outcome: string; progress?: number | null; grams?: number | null; hours?: number | null; cost?: number | null;
  loss?: number | null; reason?: string | null; stopped_by?: string | null; code?: string; part?: string;
}
export interface Pnl {
  revenue: number; print_cost: number; failure_loss: number; expenses: number; profit: number; runs: number;
  failed_runs: number; failure_rate: number; grams_used: number; grams_wasted: number; print_hours: number;
  utilisation: number; owed: number; orders_delivered: number;
}
export interface Spool {
  id: number; material: string; color?: string; brand?: string; price: number; weight_g: number; used_g: number;
  left_g: number; active: number;
}
export interface ShopEvent { id: number; t: number; who: string; kind: string; ref?: string; text: string }
export interface Overview {
  me: Me; queue: Job[]; printer: Printer | null; today: string; events: ShopEvent[]; running: Run | null;
  counts: Record<string, number>; month?: Pnl; spools?: Spool[];
}
export interface BrainAction { type: "reorder" | "price" | "rate" | "note"; [k: string]: unknown }

export class BatsyError extends Error {
  status: number;
  login?: string;
  constructor(msg: string, status: number, login?: string) {
    super(msg);
    this.status = status;
    this.login = login;
  }
}

export async function api<T = unknown>(path: string, body?: unknown, timeoutMs = 20000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(wsUrl(`/api/batsy/${path.replace(/^\//, "")}`), {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl.signal,
      cache: "no-store",
    });
    const j = await r.json().catch(() => ({ error: r.status === 404 ? "Batsy isn't connected to this site (it only works on the workstation)." : `HTTP ${r.status}` }));
    if (!r.ok || (j && typeof j === "object" && "error" in j && j.error)) {
      throw new BatsyError(j.error || j.say || `HTTP ${r.status}`, r.status, j.login);
    }
    return j as T;
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new BatsyError("Batsy took too long to answer.", 504);
    // fetch itself failed: no route to the workstation (not on Tailscale, it's off, or HTTPS isn't set up), or CORS refused
    if (e instanceof TypeError) throw new BatsyError("Can't reach the workstation from this device.", 0);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** A model file to a Batsy order, with an upload progress bar (fetch can't report upload progress). */
export function uploadModel(orderId: number, file: File, qty: number, options: Options,
                            onProgress?: (pct: number) => void): Promise<{ part: Part }> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    const q = new URLSearchParams({ order: String(orderId), name: file.name, qty: String(qty),
                                    options: JSON.stringify(options) });
    x.open("POST", wsUrl(`/api/batsy/upload?${q}`));
    x.setRequestHeader("Content-Type", "application/octet-stream");
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((100 * e.loaded) / e.total));
    x.onload = () => {
      let j: { error?: string; part?: Part } = {};
      try { j = JSON.parse(x.responseText); } catch { /* not JSON */ }
      if (x.status >= 200 && x.status < 300 && j.part) resolve(j as { part: Part });
      else reject(new BatsyError(j.error || `Upload failed (${x.status})`, x.status));
    };
    x.onerror = () => reject(new BatsyError("Upload failed: lost the connection.", 0));
    x.send(file);
  });
}

export const inr = (n: number | null | undefined) => "₹" + Math.round(n || 0).toLocaleString("en-IN");
export const hrs = (h: number | null | undefined) => {
  const m = Math.round((h || 0) * 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
};
export const grams = (g: number | null | undefined) => `${Math.round(g || 0)} g`;
export const ago = (t: number) => {
  const s = Date.now() / 1000 - t;
  return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago`
    : new Date(t * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const STATUS_LABEL: Record<string, string> = {
  quote: "Quote", confirmed: "Confirmed", printing: "Printing", ready: "Ready", delivered: "Delivered",
  cancelled: "Cancelled", waiting: "Waiting", slicing: "Slicing", failed: "Needs reprint", done: "Done",
  new: "New", estimating: "Reading", estimated: "Estimated", sliced: "Sliced", manual: "Manual",
};
export const STATUS_TONE: Record<string, string> = {
  // Architectural material & optical telemetry tones for scannable stage identification.
  quote: "bg-[#241e18] text-[#dfd1be] border border-[#4a3e31]",
  new: "bg-[#241e18] text-[#dfd1be] border border-[#4a3e31]",
  manual: "bg-[#241e18] text-[#dfd1be] border border-[#4a3e31]",
  estimated: "bg-[#241e18] text-[#dfd1be] border border-[#4a3e31]",
  estimating: "bg-[#4cc9d8]/12 text-[#83e3ee] border border-[#4cc9d8]/35",
  slicing: "bg-[#4cc9d8]/12 text-[#83e3ee] border border-[#4cc9d8]/35",
  printing: "bg-[#4cc9d8]/12 text-[#83e3ee] border border-[#4cc9d8]/35",
  confirmed: "bg-[#dfa356]/12 text-[#f0c78a] border border-[#dfa356]/35",
  waiting: "bg-[#dfa356]/12 text-[#f0c78a] border border-[#dfa356]/35",
  ready: "bg-[#7db38a]/12 text-[#a6d7b1] border border-[#7db38a]/35",
  sliced: "bg-[#7db38a]/12 text-[#a6d7b1] border border-[#7db38a]/35",
  delivered: "bg-[#1c1814] text-[#b3a490] border border-[#352d24]",
  done: "bg-[#1c1814] text-[#b3a490] border border-[#352d24]",
  cancelled: "bg-[#b84a39]/15 text-[#f09c8e] border border-[#c85a48]/40",
  failed: "bg-[#b84a39]/15 text-[#f09c8e] border border-[#c85a48]/40",
};

// --- the ERP intents (Batsy's batsy/shop/ops.py): the same door the voice tools use. Every answer is a Receipt. ---
export type ReceiptState = "drafted" | "awaiting_approval" | "queued" | "accepted" | "completed" | "failed";
export interface Receipt<T = unknown> {
  state: ReceiptState; say: string; record: T | null; source: string; issues: string[]; cid: string;
  confirm_token?: string; confirm?: string; duplicate?: boolean;
}
/** groups: orders | quote | production | reports | admin | cms | social | supply. A step that needs approval comes back as
 *  `awaiting_approval` with a `confirm_token`; send the SAME args again plus `confirm_token` to approve exactly that. */
export function erp<T = unknown>(group: string, action: string, args: Record<string, unknown> = {}): Promise<Receipt<T>> {
  return api<Receipt<T>>("erp", { group, action, args });
}
