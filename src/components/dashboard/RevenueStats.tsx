import type { Order } from "@/lib/types";
import { useRevenueMetrics } from "@/hooks/useRevenueMetrics";
import { formatINR } from "@/lib/pricing";

export function RevenueStats({ orders, loading, unavailable, period }: {
  orders: Order[];
  loading: boolean;
  unavailable: boolean;
  period: string;
}) {
  const { totalIncome, totalManufacturingCost, totalProfit, orderCount } = useRevenueMetrics(orders);
  const margin = totalIncome > 0 ? (totalProfit / totalIncome) * 100 : 0;
  const failed = orders.flatMap((order) => order.failed_prints || []);
  const lost = failed.reduce((sum, item) => sum + (item.cost || 0), 0);

  const cells = [
    { label: "Manufacturing cost", value: formatINR(totalManufacturingCost), detail: "Materials, machine and overhead" },
    { label: "Gross profit", value: formatINR(totalProfit), detail: `${margin.toFixed(1)}% margin`, tone: totalProfit < 0 ? "text-rose-300" : "text-success" },
    { label: "Profit per order", value: formatINR(orderCount ? totalProfit / orderCount : 0), detail: "Average across delivered orders" },
    { label: "Print losses", value: formatINR(lost), detail: `${failed.length} failed ${failed.length === 1 ? "print" : "prints"}`, tone: lost ? "text-rose-300" : undefined },
  ];

  return (
    <section className="pd-card pd-reticle pd-revenue" aria-labelledby="revenue-heading" aria-busy={loading}>
      <div className="pd-revenue-hero">
        <div className="pd-revenue-content relative z-10">
          <h2 id="revenue-heading" className="pd-revenue-label">Delivered revenue</h2>
          <div className="pd-display tabular-nums text-foreground">{loading || unavailable ? "—" : formatINR(totalIncome)}</div>
          <p className="pd-revenue-meta">
            {loading ? "Loading delivered orders…" : unavailable ? "Revenue is unavailable" : `${orderCount} delivered ${orderCount === 1 ? "order" : "orders"} · ${period}`}
          </p>
        </div>
        <svg
          aria-hidden
          viewBox="0 0 220 220"
          fill="none"
          className="pointer-events-none absolute -right-10 -top-10 size-56 text-brass/20"
        >
          <circle cx="110" cy="110" r="92" stroke="currentColor" strokeWidth="1" />
          <circle cx="110" cy="110" r="68" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" />
          <polygon points="110,36 184,110 110,184 36,110" stroke="currentColor" strokeWidth="0.9" />
          <line x1="18" y1="110" x2="202" y2="110" stroke="currentColor" strokeWidth="0.75" />
          <line x1="110" y1="18" x2="110" y2="202" stroke="currentColor" strokeWidth="0.75" />
        </svg>
      </div>
      <dl className="pd-revenue-metrics">
        {cells.map((cell) => (
          <div key={cell.label}>
            <dt>{cell.label}</dt>
            <dd className={cell.tone}>{loading || unavailable ? "—" : cell.value}</dd>
            {!loading && !unavailable && <dd className="pd-metric-detail">{cell.detail}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}
