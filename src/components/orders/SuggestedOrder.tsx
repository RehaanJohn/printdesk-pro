"use client";

import { useState } from "react";
import { AlertTriangle, ArrowDownUp, Check, ChevronDown, ChevronUp } from "lucide-react";
import type { Order } from "@/lib/types";
import { prettyDay, type Slot } from "@/lib/schedule";

// The Pending column's suggested order, by the same rules the website promises dates with (src/lib/schedule.ts):
// a "need it by" date first, earliest deadline first; orders without a date give way, but only until a week after
// they came in. Shown only when it differs from the current order; nothing moves until someone presses Apply.

interface Props {
  current: Order[];          // Pending, in its present order
  suggested: string[];       // Pending ids, in the suggested order
  plan: Map<string, Slot>;   // every open order's slot (ready date, deadline, late)
  onApply: () => Promise<boolean>;
}

export function SuggestedOrder({ current, suggested, plan, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState("");
  const key = suggested.join(",");
  const now = current.map((o) => o.id);
  const differs = key !== now.join(",");
  const late = current.filter((o) => plan.get(o.id)?.late);
  if (!current.length || (!differs && !late.length) || dismissed === key) return null;

  const byId = new Map(current.map((o) => [o.id, o]));
  const moved = suggested.filter((id, i) => now[i] !== id).length;

  return (
    <section aria-label="Suggested order" className={`mb-4 rounded-sm border ${late.length ? "border-rose-500/35 bg-rose-500/[0.05]" : "border-primary/35 bg-primary/[0.05]"}`}>
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        {late.length ? <AlertTriangle className="size-4 text-rose-300" aria-hidden /> : <ArrowDownUp className="size-4 text-primary" aria-hidden />}
        <p className="text-sm min-w-0 flex-1">
          {differs ? <><span className="font-semibold">Suggested order</span>: {moved} {moved === 1 ? "order moves" : "orders move"} so every date is met</> : <span className="font-semibold">The queue is in the best order</span>}
          {late.length > 0 && <span className="text-rose-300">{differs ? " · " : ", but "}{late.length} at risk of missing {late.length === 1 ? "its" : "their"} date even so</span>}
        </p>
        <button type="button" className="pd-btn pd-btn-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <ChevronUp /> : <ChevronDown />}{open ? "Hide" : "Show"}
        </button>
        {differs && <>
          <button type="button" className="pd-btn pd-btn-outline" onClick={() => setDismissed(key)}>Not now</button>
          <button type="button" className="pd-btn pd-btn-primary" disabled={busy} onClick={async () => { setBusy(true); try { if (await onApply()) setOpen(false); } finally { setBusy(false); } }}>
            <Check />{busy ? "Applying…" : "Apply"}
          </button>
        </>}
      </div>
      {open && (
        <ol className="border-t border-border divide-y divide-border text-xs">
          {suggested.map((id, i) => {
            const o = byId.get(id);
            const s = plan.get(id);
            if (!o || !s) return null;
            const from = now.indexOf(id);
            return (
              <li key={id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2">
                <span className="font-mono text-muted-foreground tabular-nums">{i + 1}.</span>
                <span className="min-w-0">
                  <span className="font-medium truncate block">{o.customer_name} <span className="text-muted-foreground font-normal">· {o.item_description.split("\n")[0]}</span></span>
                  <span className="text-muted-foreground">
                    {s.hard ? `Needs it by ${prettyDay(s.deadline)}` : `No date · gives way until ${prettyDay(s.deadline)}`}
                    {o.earliest_date ? ` · deliver from ${prettyDay(o.earliest_date)}` : ""}
                    {from !== i && <span className="text-primary"> · {from > i ? `up from ${from + 1}` : `down from ${from + 1}`}</span>}
                  </span>
                </span>
                <span className={`font-mono tabular-nums text-right ${s.late ? "text-rose-300" : "text-muted-foreground"}`}>
                  {s.late ? "At risk · " : ""}ready {prettyDay(s.ready)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
