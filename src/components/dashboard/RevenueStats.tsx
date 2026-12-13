import type { Order } from "@/lib/types";
import { useRevenueMetrics } from "@/hooks/useRevenueMetrics";
import { formatINR } from "@/lib/pricing";

export function RevenueStats({ orders }: { orders: Order[] }) {
  const { totalIncome, totalManufacturingCost, totalProfit, orderCount } = useRevenueMetrics(orders);
  const margin = totalIncome > 0 ? (totalProfit / totalIncome) * 100 : 0;
  const lost = orders.reduce((t, o) => t + (o.failed_prints || []).reduce((s, f) => s + (f.cost || 0), 0), 0);
  const failed = orders.reduce((t, o) => t + (o.failed_prints || []).length, 0);

  const cells = [
    { label: "Income", value: formatINR(totalIncome), sub: `${orderCount} delivered`, tone: "text-foreground" },
    { label: "Cost to make", value: formatINR(totalManufacturingCost), sub: "filament, machine, power, buffers", tone: "text-muted-foreground" },
    { label: "Profit", value: formatINR(totalProfit), sub: `${margin.toFixed(1)}% margin`, tone: totalProfit >= 0 ? "text-primary" : "text-rose-300" },
    { label: "Per order", value: formatINR(orderCount ? totalProfit / orderCount : 0), sub: "average profit", tone: "text-foreground" },
    { label: "Lost to failures", value: formatINR(lost), sub: `${failed} failed print${failed === 1 ? "" : "s"}`, tone: lost ? "text-rose-300" : "text-muted-foreground" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-px rounded-lg overflow-hidden border border-border bg-border">
      {cells.map((c, i) => (
        <div key={c.label} className={`bg-card px-4 py-3.5 ${i === cells.length - 1 ? "col-span-2 lg:col-span-1" : ""}`}>
          <div className="pd-eyebrow">{c.label}</div>
          <div className={`mt-1.5 text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight ${c.tone}`}>{c.value}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{c.sub}</div>
        </div>
      ))}
    </div>
  );
}
