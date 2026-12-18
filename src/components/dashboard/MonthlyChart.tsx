"use client";

import { useMemo, useState } from "react";
import { format, startOfMonth, subMonths } from "date-fns";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import type { Order } from "@/lib/types";

export function MonthlyChart({ orders, loading, unavailable }: { orders: Order[]; loading?: boolean; unavailable?: boolean }) {
  const { rates } = usePricingRates();
  const [active, setActive] = useState<number | null>(null);

  const months = useMemo(() => {
    const now = startOfMonth(new Date());
    const rows = Array.from({ length: 12 }, (_, index) => {
      const month = subMonths(now, 11 - index);
      return { key: format(month, "yyyy-MM"), label: format(month, "MMM"), full: format(month, "MMM yyyy"), income: 0, cost: 0, count: 0 };
    });
    const byMonth = new Map(rows.map((row) => [row.key, row]));
    for (const order of orders) {
      const date = new Date(order.updated_at);
      if (!Number.isFinite(date.getTime())) continue;
      const row = byMonth.get(format(date, "yyyy-MM"));
      if (!row) continue;
      row.income += Number(order.quoted_price) || 0;
      row.cost += calculatePrice({ filament_grams: order.filament_grams, print_hours: order.print_hours }, rates).manufacturing_cost;
      row.count += 1;
    }
    return rows;
  }, [orders, rates]);

  const peak = Math.max(...months.flatMap(({ income, cost }) => [income, cost]), 1);
  const scale = 10 ** Math.floor(Math.log10(peak));
  const maximum = Math.ceil(peak / scale) * scale;
  const chosen = active ?? months.length - 1;
  const selected = months[chosen];

  return (
    <section className="pd-card pd-trend df-paper" aria-labelledby="revenue-trend-heading" aria-busy={loading}>
      <header className="pd-section-header">
        <div><h2 className="pd-section-title" id="revenue-trend-heading">Revenue &amp; production cost</h2><p className="mt-1 text-xs text-muted-foreground">Last 12 months · delivered orders</p></div>
        <div className="pd-chart-legend">
          <span><i data-series="revenue" /> Revenue</span><span><i data-series="cost" /> Cost</span>
        </div>
      </header>
      {loading || unavailable ? <div className="grid place-items-center min-h-48 text-muted-foreground">{loading ? "Loading trend…" : "Trend unavailable"}</div> :
        <div className="pd-trend-body">
          <div className="pd-chart">
            <div className="pd-chart-scale tabular-nums" aria-hidden>
              {[maximum, maximum * .5, 0].map((value) => <span key={value}>{formatINR(value)}</span>)}
            </div>
            <div className="pd-chart-series">
              <div className="pd-chart-gridlines" aria-hidden />
              {months.map((row, index) => (
                <button key={row.key} type="button"
                  aria-label={`${row.full}, revenue ${formatINR(row.income)}, estimated production cost ${formatINR(row.cost)}, profit ${formatINR(row.income - row.cost)}, ${row.count} orders`}
                  aria-pressed={chosen === index} onFocus={() => setActive(index)} onPointerEnter={(event) => { if (event.pointerType === "mouse") setActive(index); }} onClick={() => setActive(index)}
                  className="pd-chart-month">
                  <span className="pd-chart-bars" aria-hidden>
                    <i data-series="revenue" style={{ height: `${Math.max(0, row.income / maximum * 100)}%` }} />
                    <i data-series="cost" style={{ height: `${Math.max(0, row.cost / maximum * 100)}%` }} />
                  </span>
                  <span className="pd-chart-month-label" aria-hidden>{row.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="pd-chart-detail tabular-nums">
            <strong>{selected.full}</strong>
            <span>Revenue <b>{formatINR(selected.income)}</b></span>
            <span>Est. cost <b>{formatINR(selected.cost)}</b></span>
            <span>Profit <b className={selected.income >= selected.cost ? "text-success" : "text-rose-300"}>{formatINR(selected.income - selected.cost)}</b></span>
          </div>
        </div>}
    </section>
  );
}
