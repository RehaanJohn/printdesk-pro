"use client";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { AddOrderForm } from "@/components/orders/AddOrderForm";

export function OrdersPage() {
  return (
    <AppShell>
      <PageHeader
        title="New Order"
        subtitle="Create a new print order."
      />
      <div className="max-w-2xl">
        <AddOrderForm />
      </div>
    </AppShell>
  );
}
