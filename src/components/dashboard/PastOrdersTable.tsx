import { Inbox } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatINR } from "@/lib/pricing";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice } from "@/lib/pricing";

export function PastOrdersTable({ orders }: { orders: Order[] }) {
    const { rates } = usePricingRates();

    if (!orders.length) {
        return (
            <div className="pd-card p-12 text-center">
                <div className="size-14 mx-auto rounded-full bg-muted grid place-items-center text-muted-foreground">
                    <Inbox className="size-6" />
                </div>
                <div className="mt-4 font-medium">No completed orders yet</div>
                <div className="text-sm text-muted-foreground mt-1">
                    Completed orders will appear here.
                </div>
            </div>
        );
    }

    return (
        <div className="pd-card overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-[11px] font-mono uppercase tracking-wider text-muted-foreground bg-muted/40">
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Item</th>
                            <th className="px-4 py-3 text-right">Income</th>
                            <th className="px-4 py-3 text-right">Mfg. Cost</th>
                            <th className="px-4 py-3 text-right">Profit</th>
                            <th className="px-4 py-3 text-right">Margin</th>
                            <th className="px-4 py-3">Completed</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.map((o) => {
                            const pricing = calculatePrice(
                                {
                                    filament_grams: o.filament_grams,
                                    print_hours: o.print_hours,
                                },
                                rates
                            );
                            const profit = o.final_price - pricing.manufacturing_cost;
                            const margin = ((profit / o.final_price) * 100).toFixed(1);

                            return (
                                <tr key={o.id} className="border-t border-border">
                                    <td className="px-4 py-3 font-medium">{o.customer_name}</td>
                                    <td className="px-4 py-3 max-w-[200px] truncate text-muted-foreground">
                                        <div className="truncate">{o.item_description}</div>
                                        <div className="text-[11px] font-mono text-muted-foreground">
                                            {Number(o.filament_grams)}g · {Number(o.print_hours)}h
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-semibold text-success">
                                        {formatINR(Number(o.final_price))}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                                        {formatINR(pricing.manufacturing_cost)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono font-semibold text-primary">
                                        {formatINR(profit)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-sm">
                                        <span className="inline-flex items-center justify-center w-12 px-2 py-1 rounded bg-primary/10 text-primary font-mono font-semibold">
                                            {margin}%
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                                        {new Date(o.updated_at).toLocaleDateString("en-IN")}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
