"use client";

// "Slice with Batsy" on an order card lands here: the site's order (read with your login) becomes its Batsy order
// (made once, found after), then on to the virtual slicer to add its model files.
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { BatsyGate, Loading, Panel } from "@/components/shop/ui";
import { supabase } from "@/integrations/supabase/client";
import { api, type ShopOrder } from "@/lib/batsy";

export function SlicerLinkPage() {
  return <AppShell><BatsyGate><Linking /></BatsyGate></AppShell>;
}

function Linking() {
  const params = useSearchParams();
  const router = useRouter();
  const [err, setErr] = useState("");
  const once = useRef(false);

  useEffect(() => {
    const id = params.get("id");
    if (!id || once.current) return;
    once.current = true;
    (async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();
      if (error || !data) throw new Error(error?.message || "That order isn't on the board.");
      const o = await api<ShopOrder>("link", { order: data });
      router.replace(`/slicer/${o.id}`);
    })().catch((e: Error) => setErr(e.message));
  }, [params, router]);

  return err ? <Panel><p className="text-sm text-rose-300">{err}</p></Panel> : <Loading />;
}
