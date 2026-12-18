import type { ReactNode } from "react";
import type { Order } from "@/lib/types";
import { useRevenueMetrics } from "@/hooks/useRevenueMetrics";
import { formatINR } from "@/lib/pricing";

export function RevenueStats({ orders, loading, unavailable, period, production }: {
  orders: Order[];
  loading: boolean;
  unavailable: boolean;
  period: string;
  production: ReactNode;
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
        {production}
      </div>
    </div>
  );
}
