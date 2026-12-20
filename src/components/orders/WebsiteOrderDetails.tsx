"use client";

import { Download, FileBox, ImageIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatINR } from "@/lib/pricing";
import { type Order } from "@/lib/types";
import { websiteRequest, websiteModelPath, WEBSITE_MODEL_BUCKET } from "@/lib/websiteOrders.mjs";
import { wsUrl } from "@/lib/workstation";

export function WebsiteOrderDetails({ order }: { order: Order }) {
  const request = websiteRequest(order);
  const [downloading, setDownloading] = useState<string | null>(null);
  if (!request) return null;

  async function download(path: string, filename: string) {
    setDownloading(path);
    try {
      const response = await fetch(wsUrl(`/api/db/storage/v1/object/authenticated/${WEBSITE_MODEL_BUCKET}/${websiteModelPath(path)}`), { cache: "no-store" });
      if (!response.ok) throw new Error("The model file could not be downloaded.");
      let blob = await response.blob();
      const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
      if (head[0] === 0x1f && head[1] === 0x8b) {  // packed in the customer's browser (gzip): hand over the real model
        blob = await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).blob();
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Model download failed.");
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="space-y-3">
      {request.items.length > 0 && <section aria-label="Requested items">
        <h4 className="pd-eyebrow mb-2">Requested items · {request.items.length}</h4>
        <ul className="divide-y divide-border rounded-sm border border-border bg-card">
          {request.items.map((item, index) => (
            <li key={item.path ?? index} className="p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium break-words min-w-0">{item.quantity} × {item.title}</p>
                {item.estimate !== null && <span className="shrink-0 font-mono text-xs tabular-nums text-primary">{formatINR(item.estimate)} est.</span>}
              </div>
              {item.settings && <p className="text-xs text-muted-foreground leading-relaxed">{item.settings}</p>}
              {item.teamPicks.length > 0 && <p className="text-[11px] text-primary">Customer left {item.teamPicks.join(", ")} to the team: choose them when slicing.</p>}
              {item.grams !== null && item.hours !== null && <p className="font-mono text-xs text-muted-foreground">{item.grams} g · {item.hours} h estimated</p>}
              {item.details && <p className="text-xs whitespace-pre-wrap break-words text-muted-foreground">{item.details}</p>}
              {item.path && item.fileName ? (
                <button type="button" className="pd-btn pd-btn-outline w-full justify-start" disabled={downloading !== null} onClick={() => void download(item.path!, item.fileName!)}>
                  <FileBox className="size-4 text-holo" /><span className="min-w-0 truncate">{downloading === item.path ? "Downloading…" : item.fileName}</span><Download className="ml-auto" />
                </button>
              ) : item.hasAttachment && <p className="text-xs text-rose-300">Model reference unavailable.</p>}
              {item.photoPath && <ReferencePhoto path={item.photoPath} title={item.title} />}
            </li>
          ))}
        </ul>
      </section>}
      {request.review && !Number(order.quoted_price) && <section className="rounded-sm border border-primary/35 bg-primary/[0.06] p-2.5 text-xs space-y-1">
        <h4 className="font-display text-[11px] uppercase tracking-[0.12em] font-semibold text-primary">Pricing pending review</h4>
        {request.shopSubtotal > 0 && <p>Priced catalogue items {formatINR(request.shopSubtotal)}</p>}
        {request.hasEstimate && <p>Known website estimates {formatINR(request.estimateTotal)} before shipping</p>}
        <p className="text-muted-foreground">Verify the custom work in the slicer before agreeing the final price.</p>
      </section>}
      {request.customerNotes && <section><h4 className="pd-eyebrow mb-1.5">Customer notes</h4><p className="text-xs whitespace-pre-wrap break-words text-muted-foreground rounded-xs border border-border bg-card p-2.5">{request.customerNotes}</p></section>}
    </div>
  );
}

const fileUrl = (path: string) => wsUrl(`/api/db/storage/v1/object/authenticated/${WEBSITE_MODEL_BUCKET}/${websiteModelPath(path)}`);

/** The customer's reference photo for a design idea: loaded when asked for (it's private), then shown in the card. */
function ReferencePhoto({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const name = path.split("/").pop() ?? "photo.jpg";

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(fileUrl(path), { cache: "no-store" });
      if (!response.ok) throw new Error("The photo could not be loaded.");
      setUrl(URL.createObjectURL(await response.blob()));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The photo could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  if (!url) return (
    <button type="button" className="pd-btn pd-btn-outline w-full justify-start" disabled={loading} onClick={() => void load()}>
      <ImageIcon className="size-4 text-holo" /><span className="min-w-0 truncate">{loading ? "Loading photo…" : "Show reference photo"}</span>
    </button>
  );
  return (
    <figure className="space-y-1.5">
      <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xs border border-border bg-card">
        {/* HEIC won't show in most browsers: the download below still works */}
        <img src={url} alt={`Reference photo for ${title}`} className="max-h-64 w-full object-contain" />
      </a>
      <a href={url} download={name} className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground"><Download className="size-3" />Download photo</a>
    </figure>
  );
}
