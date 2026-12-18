import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpRight, Columns3, Inbox, Search } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatINR } from "@/lib/pricing";
import { OrderInspection } from "@/components/orders/OrderInspection";

type SortKey = "customer" | "income" | "cost" | "profit" | "margin" | "date";

const pageSize = 15;
const densityKey = "df.ledger.compact";
const columnKey = "df.ledger.columns";
const defaultColumns = { cost: true, margin: true };

function csvText(value: string) {
  const text = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
}

export function PastOrdersTable({ orders, loading, requested }: { orders: Order[]; loading?: boolean; requested?: Order }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [compact, setCompact] = useState(false);
  const [columns, setColumns] = useState(defaultColumns);
  const [inspected, setInspected] = useState<string>();
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "date", dir: -1 });
  const scroll = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setCompact(localStorage.getItem(densityKey) === "true");
      const saved = JSON.parse(localStorage.getItem(columnKey) ?? "{}");
      setColumns({ cost: saved?.cost !== false, margin: saved?.margin !== false });
    } catch { /* optional preferences */ }
  }, []);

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

  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const activePage = Math.min(page, pages);
  const offset = (activePage - 1) * pageSize;
  const detail = orders.find((order) => order.id === inspected) ?? requested;

  function toggleDensity() {
    setCompact(!compact);
    try { localStorage.setItem(densityKey, String(!compact)); } catch { /* optional preference */ }
  }

  function toggleColumn(key: keyof typeof columns) {
    const next = { ...columns, [key]: !columns[key] };
    setColumns(next);
    if (!next[key] && sort.k === key) setSort({ k: "date", dir: -1 });
    try { localStorage.setItem(columnKey, JSON.stringify(next)); } catch { /* optional preference */ }
  }

  function navigatePage(nextPage: number) {
    setPage(nextPage);
    scroll.current?.scrollTo({ top: 0 });
  }

  function exportRows() {
    const lines = [
      "Customer,Item,Income (INR),Production cost (INR),Profit (INR),Margin (%),Delivered",
      ...rows.map(({ o, income, cost, profit, margin }) =>
        [csvText(o.customer_name), csvText(o.item_description), income, cost, profit, margin.toFixed(1), csvText(o.updated_at)].join(",")),
    ];
    const url = URL.createObjectURL(new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "dreamforge-delivered-orders.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const th = (k: SortKey, label: string, right = false) => (
    <th className={`px-4 h-10 font-normal ${right ? "text-right" : ""}`} aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button
        onClick={() => { setPage(1); setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : k === "customer" ? 1 : -1 })); }}
        className={`inline-flex items-center gap-1 pd-eyebrow hover:text-foreground ${sort.k === k ? "text-foreground" : ""}`}
      >
        {label}
        {sort.k === k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  );

  return (
    <section className="pd-card df-paper overflow-hidden" aria-label="Delivered orders">
      <header className="pd-section-header pd-ledger-header">
        <h2 className="pd-section-title">Delivered orders</h2>
        <span className="font-mono text-xs text-muted-foreground">{rows.length}</span>
        <div className="pd-ledger-tools">
        <label className="relative flex-1 min-w-0">
          <span className="sr-only">Search delivered orders</span>
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input value={q} onChange={(event) => { setQ(event.target.value); setPage(1); }} className="pd-input pl-9" placeholder="Customer or item" />
        </label>
        <button type="button" className="pd-btn pd-btn-outline" onClick={toggleDensity} aria-pressed={compact}>Compact</button>
        <details className="pd-ledger-options" onKeyDown={(event) => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}>
          <summary className="pd-btn pd-btn-outline" aria-label="Ledger columns"><Columns3 aria-hidden /><span className="hidden xl:inline">Columns</span></summary>
          <fieldset>
            <legend className="sr-only">Visible ledger columns</legend>
            <label><input type="checkbox" checked={columns.cost} onChange={() => toggleColumn("cost")} /> Production cost</label>
            <label><input type="checkbox" checked={columns.margin} onChange={() => toggleColumn("margin")} /> Profit margin</label>
          </fieldset>
        </details>
        <button type="button" className="pd-btn pd-btn-outline" onClick={exportRows} disabled={loading || rows.length === 0}><ArrowDownToLine aria-hidden /> CSV</button>
        </div>
      </header>

      {loading ? (
        <div className="p-4 space-y-2">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-10 rounded bg-raised animate-pulse" />)}</div>
      ) : rows.length === 0 ? (
        <div className="py-14 text-center px-6">
          <Inbox className="size-6 mx-auto text-brass/70" />
          <div className="mt-3 font-display text-xs font-semibold uppercase tracking-[0.12em]">{q ? "No order matches" : "Nothing delivered in this period"}</div>
          <div className="text-xs text-muted-foreground mt-1.5">{q ? "Try another name." : "Pick a longer period above, or mark an order delivered in the Queue."}</div>
        </div>
      ) : (
        <>
        <div ref={scroll} className="pd-table-scroll" tabIndex={0} role="region" aria-label="Scrollable delivered orders table">
          <table className="pd-ledger w-full text-sm" data-density={compact ? "compact" : "comfortable"}>
            <caption className="sr-only">Delivered orders, with sortable financial columns</caption>
            <thead className="text-left">
              <tr>
                {th("customer", "Customer")}
                <th className="px-4 h-10 font-normal pd-eyebrow">Item</th>
                {th("income", "Income", true)}
                {columns.cost && th("cost", "Cost", true)}
                {th("profit", "Profit", true)}
                {columns.margin && th("margin", "Margin", true)}
                {th("date", "Delivered", true)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.slice(offset, offset + pageSize).map(({ o, income, cost, profit, margin }) => (
                <tr key={o.id} className="hover:bg-raised transition-colors">
                  <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                    <button type="button" onClick={() => setInspected(o.id)} className="pd-record-link" aria-label={`Inspect ${o.item_description || "order"} for ${o.customer_name}`}>
                      {o.customer_name} <ArrowUpRight size={13} aria-hidden />
                    </button>
                  </td>
                  <td className="px-4 py-2.5 max-w-[260px]">
                    <div className="truncate text-muted-foreground">{o.item_description}</div>
                    <div className="text-[11px] font-mono text-muted-foreground/75">{Number(o.filament_grams)}g · {Number(o.print_hours)}h</div>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">{formatINR(income)}</td>
                  {columns.cost && <td className="px-4 py-2.5 text-right font-mono tabular-nums text-muted-foreground">{formatINR(cost)}</td>}
                  <td className={`px-4 py-2.5 text-right font-mono tabular-nums font-semibold ${profit >= 0 ? "text-primary" : "text-rose-300"}`}>{formatINR(profit)}</td>
                  {columns.margin && <td className="px-4 py-2.5 text-right">
                    <span className={`inline-block min-w-12 px-1.5 py-0.5 rounded-xs font-mono text-xs tabular-nums ${margin >= 40 ? "bg-success/12 text-success border border-success/30" : margin >= 15 ? "bg-raised text-foreground/85 border border-border" : "bg-rose-500/15 text-rose-300 border border-rose-500/35"}`}>
                      {margin.toFixed(0)}%
                    </span>
                  </td>}
                  <td className="px-4 py-2.5 text-right text-xs font-mono text-muted-foreground whitespace-nowrap">
                    {new Date(o.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="pd-ledger-footer">
          <span aria-live="polite">{offset + 1}–{Math.min(offset + pageSize, rows.length)} of {rows.length}</span>
          {pages > 1 && <div className="flex gap-2">
            <button className="pd-btn pd-btn-outline" disabled={activePage <= 1} onClick={() => navigatePage(activePage - 1)}>Previous</button>
            <button className="pd-btn pd-btn-outline" disabled={activePage >= pages} onClick={() => navigatePage(activePage + 1)}>Next</button>
          </div>}
        </footer>
        </>
      )}
      <OrderInspection order={detail} onClose={() => {
        setInspected(undefined);
        if (requested) {
          const url = new URL(window.location.href);
          url.searchParams.delete("order");
          window.history.replaceState(null, "", url);
        }
      }} />
    </section>
  );
}
