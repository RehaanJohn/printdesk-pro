"use client";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderCard } from "@/components/orders/OrderCard";
import { useOrders } from "@/hooks/useOrders";
import type { OrderStatus } from "@/lib/types";
import { Package, Truck } from "lucide-react";

export function QueuePage() {
  const { orders, loading, updateStatus, markDelivered, flashIds } = useOrders();

  const printerQueue = orders.filter(
    (o) => o.status === "pending" || o.status === "printing"
  );
  const deliveryQueue = orders.filter((o) => o.status === "ready_for_delivery");

  if (loading) {
    return (
      <AppShell>
        <PageHeader
          title="Queue"
          subtitle="Manage your print and delivery queues."
        />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Queue"
        subtitle="Manage your print and delivery queues."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Printer Queue */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <Package className="h-5 w-5" />
            Printer Queue
            <span className="ml-auto text-sm text-muted-foreground font-normal">
              {printerQueue.length} orders
            </span>
          </div>
          <div className="space-y-3 min-h-[400px]">
            {printerQueue.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-muted rounded-lg text-muted-foreground">
                <Package className="h-12 w-12 mb-2 opacity-50" />
                <p>No orders in printer queue</p>
                <p className="text-sm">Create an order to get started</p>
              </div>
            ) : (
              printerQueue.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  flash={flashIds.has(order.id)}
                  onUpdateStatus={updateStatus}
                  onDeliver={markDelivered}
                  showDeliverButton={false}
                />
              ))
            )}
          </div>
        </div>

        {/* Delivery Queue */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <Truck className="h-5 w-5" />
            Delivery Queue
            <span className="ml-auto text-sm text-muted-foreground font-normal">
              {deliveryQueue.length} orders
            </span>
          </div>
          <div className="space-y-3 min-h-[400px]">
            {deliveryQueue.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-muted rounded-lg text-muted-foreground">
                <Truck className="h-12 w-12 mb-2 opacity-50" />
                <p>No orders in delivery queue</p>
                <p className="text-sm">Complete printing to move orders here</p>
              </div>
            ) : (
              deliveryQueue.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  flash={flashIds.has(order.id)}
                  onUpdateStatus={updateStatus}
                  onDeliver={markDelivered}
                  showDeliverButton={true}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
