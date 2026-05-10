import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { RevenueStats } from "@/components/dashboard/RevenueStats";
import { PastOrdersTable } from "@/components/dashboard/PastOrdersTable";
import { useOrders } from "@/hooks/useOrders";

export function DashboardPage() {
    const { orders } = useOrders();

    // Filter completed orders only for revenue calculations
    const completedOrders = orders.filter((o) => o.status === "done");

    return (
        <AppShell>
            <PageHeader
                title="Revenue Dashboard"
                subtitle="View your past orders and revenue metrics."
            />
            <div className="space-y-6">
                <RevenueStats orders={completedOrders} />
                <div>
                    <h2 className="text-lg font-semibold mb-4">Completed Orders</h2>
                    <PastOrdersTable orders={completedOrders} />
                </div>
            </div>
        </AppShell>
    );
}
