"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { differenceInCalendarDays, format, isValid, parseISO } from "date-fns";
import { ArrowUpRight, CalendarClock, Check, CircleAlert, Layers3 } from "lucide-react";
import { useBatsyMe, useShop } from "@/hooks/useShop";
import { ActivityFeed } from "@/components/layout/ActivityFeed";
import { STATUS_LABEL, hrs, type Overview } from "@/lib/batsy";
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

  const attention = (
      <section className="pd-card pd-attention">
        <header className="pd-section-header">
          <div>
            <h3 className="pd-section-title">Needs attention</h3>
          </div>
          <span className="pd-attention-count font-mono" aria-label={`${needsAttention} items requiring attention`}>{loading || unavailable ? "—" : needsAttention}</span>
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
      </section>
  );

  return (
    <div className="pd-operations" aria-label="Operations overview">
      <ProductionFloor orders={orders} loading={loading} unavailable={unavailable} data={data} isLoading={isLoading} isError={isError} attention={attention} />
      <section className="pd-card df-activity-section">
        <header className="pd-section-header"><h3 className="pd-section-title">Recent activity</h3></header>
        <div className="p-4 sm:px-5">
          {isLoading ? <p className="text-sm text-muted-foreground" role="status">Loading activity…</p> : isError ? <p className="text-sm text-muted-foreground">Workstation activity is unavailable.</p> : <ActivityFeed events={data?.events} limit={3} />}
        </div>
      </section>
    </div>
  );
}

function ProductionFloor({ orders, loading, unavailable, data, isLoading, isError, attention }: DeskProps & { data?: Overview; isLoading: boolean; isError: boolean; attention: ReactNode }) {
  const printer = data?.printer;
  const state = isLoading ? "Checking" : isError ? "Unavailable" : !printer?.connected ? "Offline" : printer.paused ? "Paused" : printer.printing ? "Printing" : printer.done ? "Finished" : "Idle";
  const progress = Math.max(0, Math.min(100, Math.round(printer?.progress ?? 0)));
  const active = orders.filter((order) => activeStatuses.has(order.status));
  const stages = [
    { key: "pending", label: "Pending", count: active.filter((order) => order.status === "pending").length },
    { key: "printing", label: "Printing", count: active.filter((order) => order.status === "printing").length },
    { key: "ready", label: "Ready", count: active.filter((order) => order.status === "ready_for_delivery").length },
  ];
  const queued = data?.queue.filter((job) => job.status !== "printing" && job.status !== "done" && job.status !== "cancelled");
  const running = printer?.connected && (printer.printing || printer.paused);
  const countsAvailable = !loading && !unavailable;

  return (
    <section className="df-production" aria-labelledby="production-heading">
      <div className="df-workload">
        <div className="df-workload-header">
          <div><h3 id="production-heading">Open orders</h3><strong className="df-workload-count font-mono">{countsAvailable ? active.length : "\u2014"}</strong></div>
          <Link href="/queue" className="df-context-link">Order queue <ArrowUpRight size={16} aria-hidden /></Link>
        </div>
        {countsAvailable && <>
          <div className="df-order-track" role="img" aria-label={stages.map((stage) => `${stage.count} ${stage.label.toLowerCase()}`).join(", ")}>
            {active.length > 0 && stages.map((stage) => stage.count > 0 && <span key={stage.key} data-stage={stage.key} style={{ flexGrow: stage.count }} />)}
          </div>
          <dl className="df-order-stages">
            {stages.map((stage) => <div key={stage.key}><dt><i data-stage={stage.key} aria-hidden />{stage.label}</dt><dd className="font-mono">{stage.count}</dd></div>)}
          </dl>
        </>}
      </div>
      {attention}
      <div className="df-machine-section">
        <header className="df-production-header">
          <h3>Printer</h3>
          <div className="df-production-status" data-state={state}><span className="df-status-dot" aria-hidden /><span>{state}</span></div>
        </header>
        {running ? <div className="df-production-state">
          <div className="df-print-progress"><strong className="font-mono">{progress}<span>%</span></strong><span className="df-print-name">{printer.job || "Current print"}</span></div>
          <div className="df-progress-track">
            <progress max={100} value={progress} aria-label="Current print progress" />
            <span aria-hidden style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          {printer.remaining_s != null && printer.remaining_s > 0 && <p className="df-print-remaining">{hrs(printer.remaining_s / 3600)} remaining</p>}
        </div> : printer?.connected && (printer.hotend != null || printer.bed != null) ? <dl className="df-machine-readings">
          {printer.hotend != null && <div><dt>Nozzle</dt><dd className="font-mono">{`${Math.round(printer.hotend)}\u00b0C`}</dd></div>}
          {printer.bed != null && <div><dt>Bed</dt><dd className="font-mono">{`${Math.round(printer.bed)}\u00b0C`}</dd></div>}
        </dl> : null}
        <Link href="/printer" className="df-context-link df-production-link">Printer and jobs <ArrowUpRight size={15} aria-hidden /></Link>
      </div>
      <div className="df-queue-preview">
        <header className="df-production-header"><h3>Queued jobs</h3><strong className="font-mono df-queue-count">{queued ? queued.length : "\u2014"}</strong></header>
        {queued && queued.length > 0 ? <ol className="df-queue-list">
          {queued.slice(0, 3).map((job) => <li key={job.id}>
            <div className="min-w-0"><strong>{job.part || job.order_title || "Print job"}</strong><span>{STATUS_LABEL[job.status] || job.status.replace(/_/g, " ")}</span></div>
            {job.left_hours > 0 && <span className="font-mono">{hrs(job.left_hours)}</span>}
          </li>)}
        </ol> : <p className="text-sm text-muted-foreground">{isLoading ? "Checking queue..." : isError ? "Queue unavailable" : "No queued jobs"}</p>}
      </div>
    </section>
  );
}
