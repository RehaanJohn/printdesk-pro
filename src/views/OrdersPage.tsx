"use client";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { AddOrderForm } from "@/components/orders/AddOrderForm";

export function OrdersPage() {
  return (
    <AppShell>
      <PageHeader
        title="New order"
        subtitle="Log a job by hand. For a customer's model file, the Slicer measures and prices it for you."
      />
      <AddOrderForm />
    </AppShell>
  );
}
