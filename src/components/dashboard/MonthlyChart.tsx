"use client";

import { useMemo, useState } from "react";
import { format, startOfMonth, subMonths } from "date-fns";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import type { Order } from "@/lib/types";

/** Income and profit for the last twelve months, as paired bars. Plain SVG-free CSS: no chart library. */
export function MonthlyChart({ orders, loading }: { orders: Order[]; loading?: boolean }) {
  const { rates } = usePricingRates();
  const [hover, setHover] = useState<number | null>(null);

  const months = useMemo(() => {
    const now = startOfMonth(new Date());
    const rows = Array.from({ length: 12 }, (_, i) => {
      const m = subMonths(now, 11 - i);
      return { key: format(m, "yyyy-MM"), label: format(m, "MMM"), year: format(m, "yyyy"), income: 0, profit: 0, count: 0 };
    });
    const at = new Map(rows.map((r, i) => [r.key, i]));
    for (const o of orders) {
      const i = at.get(format(new Date(o.updated_at), "yyyy-MM"));
      if (i === undefined) continue;
      const cost = calculatePrice({ filament_grams: o.filament_grams, print_hours: o.print_hours }, rates).manufacturing_cost;
      rows[i].income += Number(o.quoted_price) || 0;
      rows[i].profit += (Number(o.quoted_price) || 0) - cost;
      rows[i].count += 1;
    }
    return rows;
  }, [orders, rates]);

  const max = Math.max(1, ...months.map((m) => m.income));
  const shown = hover ?? months.length - 1;
  const m = months[shown];

  return (
    <section className="pd-card overflow-hidden" aria-label="Income and profit by month">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 sm:px-5 h-auto min-h-12 py-2 border-b border-border">
        <h2 className="pd-eyebrow text-foreground/80">Last 12 months</h2>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="size-2 rounded-sm bg-gray-600" />Income</span>
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="size-2 rounded-sm bg-primary" />Profit</span>
        <span className="ml-auto text-xs font-mono tabular-nums text-muted-foreground">
          <span className="text-foreground">{m.label} {m.year}</span> · {formatINR(m.income)} in · <span className={m.profit >= 0 ? "text-primary" : "text-rose-300"}>{formatINR(m.profit)}</span> profit · {m.count} orders
        </span>
      </header>
      <div className="px-4 sm:px-5 pt-5 pb-3">
        <div className="h-44 flex items-end gap-1.5 sm:gap-3" onMouseLeave={() => setHover(null)}>
          {months.map((r, i) => (
            <button
              key={r.key}
              type="button"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              aria-label={`${r.label} ${r.year}: ${formatINR(r.income)} income, ${formatINR(r.profit)} profit`}
              className={`group flex-1 h-full flex items-end justify-center gap-0.5 sm:gap-1 rounded-sm transition-colors ${shown === i && hover !== null ? "bg-white/[0.03]" : ""}`}
            >
              <span className={`w-1/2 max-w-5 rounded-t-sm transition-all duration-500 ${loading ? "bg-gray-800" : "bg-gray-600 group-hover:bg-gray-500"}`} style={{ height: `${loading ? 10 : Math.max(1, (100 * r.income) / max)}%` }} />
              <span className={`w-1/2 max-w-5 rounded-t-sm transition-all duration-500 ${r.profit >= 0 ? "bg-primary" : "bg-rose-500"}`} style={{ height: `${loading ? 0 : Math.max(r.income ? 1 : 0, (100 * Math.abs(r.profit)) / max)}%` }} />
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 sm:gap-3 mt-2 border-t border-border pt-2">
          {months.map((r, i) => (
            <span key={r.key} className={`flex-1 text-center text-[10px] font-mono ${shown === i ? "text-foreground" : "text-gray-500"}`}>{r.label}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
