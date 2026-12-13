import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Inbox, Search } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatINR } from "@/lib/pricing";

type SortKey = "customer" | "income" | "cost" | "profit" | "margin" | "date";

export function PastOrdersTable({ orders, loading }: { orders: Order[]; loading?: boolean }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "date", dir: -1 });

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const r = orders
      .filter((o) => !needle || `${o.customer_name} ${o.item_description}`.toLowerCase().includes(needle))
      .map((o) => {
        const income = Number(o.quoted_price) || 0;
        const cost = Number(o.production_cost) || 0;
        const profit = income - cost;
        return { o, income, cost, profit, margin: income > 0 ? (profit / income) * 100 : 0, date: new Date(o.updated_at).getTime() };
      });
    const val = (x: (typeof r)[number]) => (sort.k === "customer" ? x.o.customer_name.toLowerCase() : x[sort.k]);
    return r.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }, [orders, q, sort]);

  const th = (k: SortKey, label: string, right = false) => (
    <th className={`px-4 h-10 font-normal ${right ? "text-right" : ""}`} aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button
        onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : k === "customer" ? 1 : -1 }))}
        className={`inline-flex items-center gap-1 pd-eyebrow hover:text-foreground ${sort.k === k ? "text-foreground" : ""}`}
      >
        {label}
        {sort.k === k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  );

  return (
    <section className="pd-card overflow-hidden" aria-label="Delivered orders">
      <header className="flex items-center gap-3 px-4 sm:px-5 h-14 border-b border-border">
        <h2 className="text-sm font-semibold">Delivered orders</h2>
        <span className="font-mono text-xs text-muted-foreground">{rows.length}</span>
        <label className="relative ml-auto w-full max-w-60">
          <span className="sr-only">Search delivered orders</span>
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="pd-input pl-9 !h-8" placeholder="Customer or item" />
        </label>
      </header>

      {loading ? (
        <div className="p-4 space-y-2">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-10 rounded bg-raised animate-pulse" />)}</div>
      ) : rows.length === 0 ? (
        <div className="py-14 text-center px-6">
          <Inbox className="size-6 mx-auto text-gray-600" />
          <div className="mt-3 text-sm font-medium">{q ? "No order matches" : "Nothing delivered in this period"}</div>
          <div className="text-xs text-muted-foreground mt-1">{q ? "Try another name." : "Pick a longer period above, or mark an order delivered in the Queue."}</div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left border-b border-border">
              <tr>
                {th("customer", "Customer")}
                <th className="px-4 h-10 font-normal pd-eyebrow">Item</th>
                {th("income", "Income", true)}
                {th("cost", "Cost", true)}
                {th("profit", "Profit", true)}
                {th("margin", "Margin", true)}
                {th("date", "Delivered", true)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ o, income, cost, profit, margin }) => (
                <tr key={o.id} className="hover:bg-raised transition-colors">
                  <td className="px-4 py-2.5 font-medium whitespace-nowrap">{o.customer_name}</td>
                  <td className="px-4 py-2.5 max-w-[260px]">
                    <div className="truncate text-muted-foreground">{o.item_description}</div>
                    <div className="text-[11px] font-mono text-gray-500">{Number(o.filament_grams)}g · {Number(o.print_hours)}h</div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatINR(income)}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-muted-foreground">{formatINR(cost)}</td>
                  <td className={`px-4 py-2.5 text-right font-mono tabular-nums font-semibold ${profit >= 0 ? "text-primary" : "text-rose-300"}`}>{formatINR(profit)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={`inline-block min-w-12 px-1.5 py-0.5 rounded font-mono text-xs tabular-nums ${margin >= 40 ? "bg-emerald-500/10 text-emerald-300" : margin >= 15 ? "bg-raised text-foreground/80" : "bg-rose-500/15 text-rose-300"}`}>
                      {margin.toFixed(0)}%
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-xs font-mono text-muted-foreground whitespace-nowrap">
                    {new Date(o.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
