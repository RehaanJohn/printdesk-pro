"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { RevenueStats } from "@/components/dashboard/RevenueStats";
import { MonthlyChart } from "@/components/dashboard/MonthlyChart";
import { PastOrdersTable } from "@/components/dashboard/PastOrdersTable";
import { useOrders } from "@/hooks/useOrders";
import type { Order } from "@/lib/types";

const PERIODS = [
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
  { key: "ytd", label: "This year", days: -1 },
  { key: "all", label: "All time", days: 0 },
] as const;

export function DashboardPage() {
  const { getDeliveredOrders } = useOrders();
  const [all, setAll] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["key"]>("90");

  useEffect(() => {
    getDeliveredOrders()
      .then(setAll)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [getDeliveredOrders]);

  const orders = useMemo(() => {
    const p = PERIODS.find((x) => x.key === period)!;
    if (p.days === 0) return all;
    const from = p.days === -1 ? new Date(new Date().getFullYear(), 0, 1).getTime() : Date.now() - p.days * 864e5;
    return all.filter((o) => new Date(o.updated_at).getTime() >= from);
  }, [all, period]);

  return (
    <AppShell>
      <PageHeader
        title="Revenue"
        subtitle="Delivered orders only: what came in, what it cost to make, and what was left."
        actions={
          <div className="flex gap-0.5 p-1 rounded-lg border border-border bg-card" role="tablist" aria-label="Period">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                role="tab"
                aria-selected={period === p.key}
                onClick={() => setPeriod(p.key)}
                className={`h-8 px-3 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${period === p.key ? "bg-raised text-foreground shadow-[inset_0_-2px_0_var(--color-primary)]" : "text-muted-foreground hover:text-foreground"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        }
      />
      <div className="space-y-4">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-px rounded-lg overflow-hidden border border-border bg-border">
            {Array.from({ length: 5 }, (_, i) => <div key={i} className="bg-card h-[5.25rem] animate-pulse" />)}
          </div>
        ) : (
          <RevenueStats orders={orders} />
        )}
        <MonthlyChart orders={all} loading={loading} />
        <PastOrdersTable orders={orders} loading={loading} />
      </div>
    </AppShell>
  );
}
