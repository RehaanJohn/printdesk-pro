"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { RevenueStats } from "@/components/dashboard/RevenueStats";
import { PastOrdersTable } from "@/components/dashboard/PastOrdersTable";
import { useOrders } from "@/hooks/useOrders";
import type { Order } from "@/lib/types";

export function DashboardPage() {
  const { getDeliveredOrders } = useOrders();
  const [deliveredOrders, setDeliveredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDeliveredOrders()
      .then(setDeliveredOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [getDeliveredOrders]);

  return (
    <AppShell>
      <PageHeader title="Revenue Dashboard" subtitle="View your completed orders and revenue metrics." />
      <div className="space-y-6">
        <RevenueStats orders={deliveredOrders} />
        <div>
          <h2 className="text-lg font-semibold mb-4">Completed Orders</h2>
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-line border-t-primary" />
            </div>
          ) : (
            <PastOrdersTable orders={deliveredOrders} />
          )}
        </div>
      </div>
    </AppShell>
  );
}
