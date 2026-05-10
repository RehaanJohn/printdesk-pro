import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice } from "@/lib/pricing";
import type { Order } from "@/lib/types";

interface RevenueMetrics {
    totalIncome: number;
    totalManufacturingCost: number;
    totalProfit: number;
    orderCount: number;
}

export function useRevenueMetrics(orders: Order[]): RevenueMetrics {
    const { rates } = usePricingRates();

    let totalIncome = 0;
    let totalManufacturingCost = 0;

    orders.forEach((order) => {
        totalIncome += order.final_price;

        // Calculate manufacturing cost for this order
        const pricing = calculatePrice(
            {
                filament_grams: order.filament_grams,
                print_hours: order.print_hours,
            },
            rates
        );
        totalManufacturingCost += pricing.manufacturing_cost;
    });

    const totalProfit = totalIncome - totalManufacturingCost;

    return {
        totalIncome,
        totalManufacturingCost,
        totalProfit,
        orderCount: orders.length,
    };
}
