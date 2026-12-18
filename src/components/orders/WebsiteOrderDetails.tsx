"use client";

import { Download, FileBox } from "lucide-react";
import { useState } from "react";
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
      const url = URL.createObjectURL(await response.blob());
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
              {item.grams !== null && item.hours !== null && <p className="font-mono text-xs text-muted-foreground">{item.grams} g · {item.hours} h estimated</p>}
              {item.details && <p className="text-xs whitespace-pre-wrap break-words text-muted-foreground">{item.details}</p>}
              {item.path && item.fileName ? (
                <button type="button" className="pd-btn pd-btn-outline w-full justify-start" disabled={downloading !== null} onClick={() => void download(item.path!, item.fileName!)}>
                  <FileBox className="size-4 text-holo" /><span className="min-w-0 truncate">{downloading === item.path ? "Downloading…" : item.fileName}</span><Download className="ml-auto" />
                </button>
              ) : item.hasAttachment && <p className="text-xs text-rose-300">Model reference unavailable.</p>}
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
