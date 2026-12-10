// The browser's database client. It never talks to Supabase: everything goes to this site's /api/db gateway on the
// workstation (db-gateway.mjs), which checks who you are by Tailscale address, holds the real key, and caches it
// all so the data is still there when Supabase or the internet is down.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { workstationBase, wsUrl } from "@/lib/workstation";

function createSupabaseClient() {
  const url = typeof window !== "undefined" ? `${workstationBase() || window.location.origin}/api/db` : "http://localhost/api/db";
  // supabase-js insists on a key; the gateway throws this one away and uses its own.
  return createClient<Database>(url, "gateway", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// import { supabase } from "@/integrations/supabase/client";
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});

export interface Change<T = Record<string, unknown>> {
  table: string;
  eventType: "INSERT" | "UPDATE" | "DELETE";
  new: T;
  old: Partial<T>;
}

// One stream from the gateway for every table (Supabase Realtime, plus changes made while it was offline).
let source: EventSource | null = null;
const subs = new Set<(c: Change) => void>();

/** Live changes to `table`, in Supabase Realtime's payload shape. Returns the unsubscribe. */
export function subscribeTable<T = Record<string, unknown>>(table: string, cb: (c: Change<T>) => void): () => void {
  const fn = (c: Change) => c.table === table && cb(c as Change<T>);
  subs.add(fn);
  if (!source && typeof window !== "undefined") {
    source = new EventSource(wsUrl("/api/db/changes"));
    source.onmessage = (e) => {
      try {
        const c = JSON.parse(e.data) as Change;
        subs.forEach((s) => s(c));
      } catch { /* a ping */ }
    };
  }
  return () => {
    subs.delete(fn);
    if (!subs.size && source) {
      source.close();
      source = null;
    }
  };
}

/** Public file URLs point at Supabase itself (the public website shows them), not at this gateway. */
export function publicFileUrl(bucket: string, path: string): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  return `${base}/storage/v1/object/public/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
