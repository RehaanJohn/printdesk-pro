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

type DeskProps = { orders: Order[]; loading: boolean; unavailable: boolean };

export function OperationsDesk({ orders, loading, unavailable }: DeskProps) {
  const { data, isLoading, isError } = useShop<Overview>("overview", 5000);
  const { isAdmin } = useBatsyMe();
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
        <header className="pd-section-header"><h2 className="pd-section-title">Recent activity</h2></header>
        <div className="p-4 sm:px-5">
          {isLoading ? <p className="text-sm text-muted-foreground" role="status">Loading activity…</p> : isError ? <p className="text-sm text-muted-foreground">Workstation activity is unavailable.</p> : <ActivityFeed events={data?.events} limit={3} />}
        </div>
      </section>
    </aside>
  );
}

export function ProductionFloor({ orders, loading, unavailable }: DeskProps) {
  const { data, isLoading, isError } = useShop<Overview>("overview", 5000);
  const printer = data?.printer;
  const state = isLoading ? "Checking" : isError ? "Unavailable" : !printer?.connected ? "Offline" : printer.paused ? "Paused" : printer.printing ? "Printing" : printer.done ? "Finished" : "Idle";
  const progress = Math.max(0, Math.min(100, Math.round(printer?.progress ?? 0)));
  const active = orders.filter((order) => activeStatuses.has(order.status));
  const running = printer?.connected && (printer.printing || printer.paused);

  return (
    <section className="df-production" aria-labelledby="production-heading">
      <header className="df-production-header">
        <h2 id="production-heading">Production floor</h2>
        <Printer size={20} strokeWidth={1.6} aria-hidden />
      </header>
      <div className="df-production-state">
        <div className="df-production-status" data-state={state}>
          <span className="df-status-dot" aria-hidden />
          <span>Printer {state.toLowerCase()}</span>
        </div>
        {running ? <>
          <div className="df-print-progress"><strong>{progress}<span>%</span></strong><span className="df-print-name">{printer.job || "Current print"}</span></div>
          <div className="df-progress-track">
            <progress max={100} value={progress} aria-label="Current print progress" />
            <span aria-hidden style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
        </> : <div className="df-print-idle">{state}</div>}
      </div>
      <dl className="df-production-figures">
        <div><dt>Open orders</dt><dd>{loading || unavailable ? "\u2014" : active.length}</dd></div>
        <div><dt>Queued jobs</dt><dd>{data ? data.queue.filter((job) => job.status !== "printing").length : "\u2014"}</dd></div>
      </dl>
      <Link href="/printer" className="df-production-link">Printer and jobs <ArrowUpRight size={17} aria-hidden /></Link>
    </section>
  );
}
