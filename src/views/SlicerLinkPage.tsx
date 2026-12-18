"use client";

// "Slice with Batsy" on an order card lands here: the site's order (read with your login) becomes its Batsy order
// (made once, found after), then on to the virtual slicer to add its model files.
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BatsyGate, Loading, Panel } from "@/components/shop/ui";
import { supabase } from "@/integrations/supabase/client";
import { api, type ShopOrder } from "@/lib/batsy";
import { isWebsiteOrder } from "@/lib/websiteOrders.mjs";

export function SlicerLinkPage() {
  return <BatsyGate><Linking /></BatsyGate>;
}

function Linking() {
  const params = useSearchParams();
  const router = useRouter();
  const [err, setErr] = useState("");
  const [retry, setRetry] = useState(0);
  const [importing, setImporting] = useState(false);
  const once = useRef(false);

  useEffect(() => {
    const id = params.get("id");
    if (!id || once.current) return;
    once.current = true;
    (async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();
      if (error || !data) throw new Error(error?.message || "That order isn't on the board.");
      const website = isWebsiteOrder(data);
      setImporting(website);
      const o = website
        ? await api<ShopOrder>(`website-import?id=${encodeURIComponent(id)}`, {}, 10 * 60 * 1000)
        : await api<ShopOrder>("link", { order: data });
      router.replace(`/slicer/${o.id}`);
    })().catch((e: Error) => setErr(e.message));
  }, [params, router, retry]);

  return err ? <Panel><p className="text-sm text-rose-300">{err}</p><button className="pd-btn pd-btn-outline mt-3" onClick={() => { once.current = false; setErr(""); setRetry(value => value + 1); }}>Retry</button></Panel>
    : <><Loading />{importing && <p className="text-center text-sm text-muted-foreground">Importing the customer's models into the slicer…</p>}</>;
}
