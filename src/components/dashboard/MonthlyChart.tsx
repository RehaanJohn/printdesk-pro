"use client";

import { useMemo, useState } from "react";
import { differenceInCalendarMonths, eachMonthOfInterval, eachQuarterOfInterval, eachWeekOfInterval, eachYearOfInterval, endOfMonth, endOfQuarter, endOfWeek, endOfYear, format, startOfMonth, startOfQuarter, startOfWeek, startOfYear } from "date-fns";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import type { Order } from "@/lib/types";

const weekOptions = { weekStartsOn: 1 as const };

export function MonthlyChart({ orders, from, period, loading, unavailable }: { orders: Order[]; from: Date | null; period: string; loading?: boolean; unavailable?: boolean }) {
  const { rates } = usePricingRates();
  const [active, setActive] = useState<{ period: string; key: string } | null>(null);

  const { rows, resolution } = useMemo(() => {
    const dated = orders.map((order) => ({ order, date: new Date(order.updated_at) })).filter(({ date }) => Number.isFinite(date.getTime()));
    const now = new Date();
    const start = from ?? dated.reduce((earliest, { date }) => date < earliest ? date : earliest, now);
    const end = dated.reduce((latest, { date }) => date > latest ? date : latest, now);
    const interval = { start, end };
    const months = differenceInCalendarMonths(end, start) + 1;
    const unit = period === "30 days" ? "week" : months > 36 ? "year" : months > 12 ? "quarter" : "month";
    const bucket = unit === "week" ? (date: Date) => startOfWeek(date, weekOptions) : unit === "year" ? startOfYear : unit === "quarter" ? startOfQuarter : startOfMonth;
    const last = unit === "week" ? (date: Date) => endOfWeek(date, weekOptions) : unit === "year" ? endOfYear : unit === "quarter" ? endOfQuarter : endOfMonth;
    const starts = unit === "week" ? eachWeekOfInterval(interval, weekOptions) : unit === "year" ? eachYearOfInterval(interval) : unit === "quarter" ? eachQuarterOfInterval(interval) : eachMonthOfInterval(interval);
    const rows = starts.map((date) => {
      const firstDay = date < start ? start : date;
      const lastDay = last(date) > end ? end : last(date);
      const label = unit === "week" ? format(firstDay, "d MMM") : unit === "year" ? format(date, "yyyy") : unit === "quarter" ? format(date, "QQQ yy") : format(date, start.getFullYear() === end.getFullYear() ? "MMM" : "MMM yy");
      const full = `${format(firstDay, "d MMM yyyy")} - ${format(lastDay, "d MMM yyyy")}`;
      return { key: format(date, "yyyy-MM-dd"), label, full, income: 0, cost: 0, count: 0 };
    });
    const byKey = new Map(rows.map((row) => [row.key, row]));
    for (const { order, date } of dated) {
      const row = byKey.get(format(bucket(date), "yyyy-MM-dd"));
      if (!row) continue;
      row.income += Number(order.quoted_price) || 0;
      row.cost += calculatePrice({ filament_grams: order.filament_grams, print_hours: order.print_hours }, rates).manufacturing_cost;
      row.count += 1;
    }
    return { rows, resolution: unit === "week" ? "Weekly" : unit === "year" ? "Yearly" : unit === "quarter" ? "Quarterly" : "Monthly" };
  }, [orders, rates, from, period]);

  const peak = Math.max(...rows.flatMap(({ income, cost }) => [income, cost]), 0);
  const hasValues = peak > 0;
  const scale = 10 ** Math.floor(Math.log10(Math.max(peak, 2)));
  const maximum = Math.max(2, Math.ceil(peak / scale) * scale);
  const selected = (active?.period === period ? rows.find((row) => row.key === active.key) : undefined)
    ?? [...rows].reverse().find((row) => row.count > 0 && (row.income > 0 || row.cost > 0));

  return (
    <section className="pd-card pd-trend df-paper" aria-labelledby="revenue-trend-heading" aria-busy={loading}>
      <header className="pd-section-header">
        <div><h3 className="pd-section-title" id="revenue-trend-heading">Revenue &amp; production cost</h3><p className="df-chart-scope">{period} {"\u00b7"} {resolution} {"\u00b7"} Delivered orders</p></div>
        <div className="pd-chart-legend">
          <span><i data-series="revenue" /> Revenue</span><span><i data-series="cost" /> Cost</span>
        </div>
      </header>
      {loading || unavailable ? <div className="grid place-items-center min-h-48 text-muted-foreground">{loading ? "Loading trend..." : "Trend unavailable"}</div> :
        <div className="pd-trend-body">
          {!hasValues && <p className="df-chart-empty">No delivered revenue or production cost for this period.</p>}
          <div className="pd-chart" data-empty={!hasValues || undefined}>
            <div className="pd-chart-scale tabular-nums" aria-hidden>
              {hasValues ? [maximum, maximum * .5, 0].map((value) => <span key={value}>{formatINR(value)}</span>) : <span className="df-chart-zero">{formatINR(0)}</span>}
            </div>
            <div className="pd-chart-series" data-empty={!hasValues || undefined} style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
              <div className="pd-chart-gridlines" aria-hidden />
              {rows.map((row) => (
                <button key={row.key} type="button"
                  aria-label={`${row.full}, revenue ${formatINR(row.income)}, estimated production cost ${formatINR(row.cost)}, profit ${formatINR(row.income - row.cost)}, ${row.count} orders`}
                  aria-pressed={selected?.key === row.key} onFocus={() => setActive({ period, key: row.key })} onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive({ period, key: row.key }); }} onClick={() => setActive({ period, key: row.key })}
                  className="pd-chart-month">
                  <span className="pd-chart-bars" aria-hidden>
                    <i data-series="revenue" style={{ height: `${Math.max(0, row.income / maximum * 100)}%`, visibility: row.income > 0 ? "visible" : "hidden" }} />
                    <i data-series="cost" style={{ height: `${Math.max(0, row.cost / maximum * 100)}%`, visibility: row.cost > 0 ? "visible" : "hidden" }} />
                  </span>
                  <span className="pd-chart-month-label" aria-hidden>{row.label}</span>
                </button>
              ))}
            </div>
          </div>
          {selected && <div className="pd-chart-detail tabular-nums">
            <strong>{selected.full}</strong>
            <span>Revenue <b>{formatINR(selected.income)}</b></span>
            <span>Est. cost <b>{formatINR(selected.cost)}</b></span>
            <span>Profit <b className={selected.income >= selected.cost ? "text-success" : "text-rose-300"}>{formatINR(selected.income - selected.cost)}</b></span>
          </div>}
        </div>}
    </section>
  );
}
