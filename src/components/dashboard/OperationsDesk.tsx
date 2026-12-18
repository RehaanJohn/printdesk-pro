"use client";

import Link from "next/link";
import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import { ArrowUpRight, CalendarClock, Check, CircleAlert, Layers3, Printer } from "lucide-react";
import { useBatsyMe, useShop } from "@/hooks/useShop";
import { ActivityFeed } from "@/components/layout/ActivityFeed";
import type { Overview } from "@/lib/batsy";
import { formatINR } from "@/lib/pricing";
import type { Order } from "@/lib/types";

const activeStatuses = new Set(["pending", "printing", "ready_for_delivery"]);
const lowStockGrams = 150;

export function OperationsDesk({ orders, loading, unavailable }: { orders: Order[]; loading: boolean; unavailable: boolean }) {
  const { data, isLoading, isError } = useShop<Overview>("overview", 5000);
  const { isAdmin } = useBatsyMe();
  const printer = data?.printer;
  const state = isLoading ? "Checking" : isError ? "Unavailable" : !printer?.connected ? "Offline" : printer.paused ? "Paused" : printer.printing ? "Printing" : printer.done ? "Finished" : "Idle";
  const progress = Math.max(0, Math.min(100, Math.round(printer?.progress ?? 0)));
  const active = orders.filter((order) => activeStatuses.has(order.status));
  const due = active.flatMap((order) => {
    if (!order.due_date) return [];
    const date = parseISO(order.due_date);
    if (!isValid(date)) return [];
    return [{ order, date, days: differenceInCalendarDays(date, new Date()) }];
  }).filter((entry) => entry.days <= 7).sort((a, b) => a.days - b.days);
  const low = isAdmin ? (data?.spools ?? []).filter(({ active, left_g }) => active && left_g <= lowStockGrams) : [];
  const balance = isAdmin ? data?.month?.owed ?? 0 : 0;
  const needsAttention = due.length + low.length + Number(balance > 0);

  return (
    <aside className="pd-operations" aria-label="Operations overview">
      <section className="pd-card pd-attention">
        <header className="pd-section-header">
          <div>
            <h2 className="pd-section-title">Needs attention</h2>
          </div>
          <span className="pd-attention-count" aria-label={`${needsAttention} items requiring attention`}>{loading ? "—" : needsAttention}</span>
        </header>
        <div className="pd-attention-body">
          {loading && <p className="text-sm text-muted-foreground" role="status">Checking order deadlines…</p>}
          {unavailable && <p className="text-sm text-muted-foreground" role="status">Order deadlines are unavailable.</p>}
          {!loading && !unavailable && needsAttention === 0 && (
            <div className="pd-attention-item">
              <Check size={17} className="text-success" aria-hidden />
              <div><strong>No deadlines in the next 7 days</strong><p>Open orders with due dates appear here.</p></div>
            </div>
          )}
          {due.slice(0, 3).map(({ order, date, days }) => (
            <Link href={`/queue?order=${encodeURIComponent(order.id)}`} key={order.id} className="pd-attention-item">
              {days < 0 ? <CircleAlert size={17} className="text-rose-300" aria-hidden /> : <CalendarClock size={17} className="text-primary" aria-hidden />}
              <div><strong>{order.item_description || order.customer_name}</strong><p>{days < 0 ? `${-days}d overdue` : days === 0 ? "Due today" : `Due ${format(date, "d MMM")}`} · {order.customer_name}</p></div>
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          ))}
          {low.length > 0 && (
            <Link href="/printer" className="pd-attention-item">
              <Layers3 size={17} className="text-primary" aria-hidden />
              <div><strong>{low.length} low-stock {low.length === 1 ? "spool" : "spools"}</strong><p>Active spools with {lowStockGrams} g or less remaining</p></div>
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          )}
          {balance > 0 && (
            <Link href="/printer" className="pd-attention-item">
              <CircleAlert size={17} className="text-primary" aria-hidden />
              <div><strong>{formatINR(balance)} outstanding</strong><p>Current month · workstation records</p></div>
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          )}
        </div>
        <Link href="/queue" className="pd-panel-link">Open order queue <ArrowUpRight size={14} aria-hidden /></Link>
      </section>

      <section className="pd-card">
        <header className="pd-section-header"><h2 className="pd-section-title">Production floor</h2><Printer size={18} className="text-primary" aria-hidden /></header>
        <div className="px-4 sm:px-5 py-4 space-y-3">
          <div className="flex justify-between gap-3 text-sm"><span className="text-muted-foreground">Printer</span><strong className={state === "Printing" ? "text-holo" : state === "Paused" ? "text-warning" : ""}>{state}</strong></div>
          {printer?.connected && (printer.printing || printer.paused) && (
            <>
              <div className="flex justify-between gap-3 text-xs"><span className="truncate">{printer.job || "Current print"}</span><span className="font-mono tabular-nums text-holo">{progress}%</span></div>
              <progress className="pd-instrument" max={100} value={progress} aria-label="Current print progress" />
            </>
          )}
          <dl className="pd-production-figures">
            <div><dt>Open orders</dt><dd>{loading || unavailable ? "—" : active.length}</dd></div>
            <div><dt>Queued jobs</dt><dd>{data ? data.queue.filter((job) => job.status !== "printing").length : "—"}</dd></div>
          </dl>
        </div>
        <Link href="/printer" className="pd-panel-link">Printer and jobs <ArrowUpRight size={14} aria-hidden /></Link>
      </section>

      <section className="pd-card">
        <header className="pd-section-header"><h2 className="pd-section-title">Recent activity</h2></header>
        <div className="p-4 sm:px-5">
          {isLoading ? <p className="text-sm text-muted-foreground" role="status">Loading activity…</p> : isError ? <p className="text-sm text-muted-foreground">Workstation activity is unavailable.</p> : <ActivityFeed events={data?.events} limit={3} />}
        </div>
      </section>
    </aside>
  );
}
