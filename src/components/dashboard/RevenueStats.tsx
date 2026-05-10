import { TrendingUp, DollarSign, Zap, ShoppingCart } from "lucide-react";
import type { Order } from "@/lib/types";
import { useRevenueMetrics } from "@/hooks/useRevenueMetrics";
import { formatINR } from "@/lib/pricing";

export function RevenueStats({ orders }: { orders: Order[] }) {
    const { totalIncome, totalManufacturingCost, totalProfit, orderCount } =
        useRevenueMetrics(orders);

    const profitMargin = totalIncome > 0 ? (totalProfit / totalIncome) * 100 : 0;

    const stats = [
        {
            label: "Total Income",
            value: formatINR(totalIncome),
            icon: DollarSign,
            color: "text-success",
            dot: "bg-success",
            subtext: `${orderCount} orders`,
        },
        {
            label: "Manufacturing Cost",
            value: formatINR(totalManufacturingCost),
            icon: Zap,
            color: "text-warning",
            dot: "bg-warning",
            subtext: "Material & Labor",
        },
        {
            label: "Total Profit",
            value: formatINR(totalProfit),
            icon: TrendingUp,
            color: "text-primary",
            dot: "bg-primary",
            subtext: `${profitMargin.toFixed(1)}% margin`,
        },
        {
            label: "Avg. Per Order",
            value: formatINR(orderCount > 0 ? totalProfit / orderCount : 0),
            icon: ShoppingCart,
            color: "text-foreground",
            dot: "bg-foreground/60",
            subtext: "Profit per order",
        },
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((s) => {
                const Icon = s.icon;
                return (
                    <div key={s.label} className="pd-card p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                {s.label}
                            </span>
                            <span className={`size-2 rounded-full ${s.dot}`} />
                        </div>
                        <div className="mt-4 flex items-end justify-between">
                            <div>
                                <span className={`font-mono text-2xl font-semibold ${s.color}`}>
                                    {s.value}
                                </span>
                                <div className="mt-2 text-xs text-muted-foreground">
                                    {s.subtext}
                                </div>
                            </div>
                            <Icon className="size-5 text-muted-foreground" />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
