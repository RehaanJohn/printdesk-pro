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
  const margin = orderCount > 0 && totalIncome > 0 ? (totalProfit / totalIncome) * 100 : null;
  const failed = orders.flatMap((order) => order.failed_prints || []);
  const lost = failed.reduce((sum, item) => sum + (item.cost || 0), 0);

  const cells = [
    { label: "Manufacturing cost", value: formatINR(totalManufacturingCost), detail: "Materials, machine and overhead" },
    { label: "Gross profit", value: formatINR(totalProfit), detail: margin === null ? "\u2014 margin" : `${margin.toFixed(1)}% margin`, tone: totalProfit < 0 ? "text-rose-300" : totalProfit > 0 ? "text-success" : undefined },
    { label: "Profit per order", value: orderCount ? formatINR(totalProfit / orderCount) : "\u2014", detail: "Average across delivered orders" },
    { label: "Print losses", value: formatINR(lost), detail: `${failed.length} failed ${failed.length === 1 ? "print" : "prints"}`, tone: lost ? "text-rose-300" : undefined },
  ];

  return (
    <div className="pd-revenue">
      <section className="pd-revenue-hero" aria-labelledby="revenue-heading" aria-busy={loading}>
        <div className="pd-revenue-content relative z-10">
          <h2 id="revenue-heading" className="pd-revenue-label">Delivered revenue</h2>
          <div key={period} className="pd-display tabular-nums text-foreground df-revenue-amount">{loading || unavailable ? "—" : formatINR(totalIncome)}</div>
          <p className="pd-revenue-meta">
            {loading ? "Loading delivered orders…" : unavailable ? "Revenue is unavailable" : `${orderCount} delivered ${orderCount === 1 ? "order" : "orders"} · ${period}`}
          </p>
        </div>
      </section>
      <div className="df-summary-row">
        <dl className="pd-revenue-metrics df-paper">
          {cells.map((cell) => (
            <div key={cell.label}>
              <dt>{cell.label}</dt>
              <dd className={cell.tone}>{loading || unavailable ? "—" : cell.value}</dd>
              {!loading && !unavailable && <dd className="pd-metric-detail">{cell.detail}</dd>}
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
