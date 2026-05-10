import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatsRow } from "@/components/orders/StatsRow";
import { AddOrderForm } from "@/components/orders/AddOrderForm";
import { OrdersTable } from "@/components/orders/OrdersTable";
import { useOrders } from "@/hooks/useOrders";

export function OrdersPage() {
  const { orders, loading, updateStatus, remove, flashIds } = useOrders();

  return (
    <AppShell>
      <PageHeader
        title="Orders Dashboard"
        subtitle="Live queue for the print floor."
      />
      <div className="space-y-6">
        <StatsRow orders={orders} />
        <AddOrderForm />
        <OrdersTable
          orders={orders}
          loading={loading}
          flashIds={flashIds}
          onUpdateStatus={updateStatus}
          onDelete={remove}
        />
      </div>
    </AppShell>
  );
}
