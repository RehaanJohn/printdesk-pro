"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { RevenueStats } from "@/components/dashboard/RevenueStats";
import { MonthlyChart } from "@/components/dashboard/MonthlyChart";
import { OperationsDesk } from "@/components/dashboard/OperationsDesk";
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
  const { getDeliveredOrders, orders: openOrders, loading: openLoading, loadError: openError } = useOrders();
  const [all, setAll] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["key"]>("90");
  const requestedOrder = useSearchParams().get("order");
  const selection = PERIODS.find((item) => item.key === period)!;

  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(false);
    getDeliveredOrders().then((orders) => { if (current) setAll(orders); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [getDeliveredOrders, attempt]);

  const orders = useMemo(() => {
    if (selection.days === 0) return all;
    const from = selection.days === -1 ? new Date(new Date().getFullYear(), 0, 1).getTime() : Date.now() - selection.days * 864e5;
    return all.filter((order) => new Date(order.updated_at).getTime() >= from);
  }, [all, selection]);

  return (
    <>
      <PageHeader
        title="Studio overview"
        subtitle="Revenue, production status and the orders that need your attention."
        actions={
          <div className="pd-segmented" role="group" aria-label="Revenue period">
            {PERIODS.map(({ key, label }) => <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>{label}</button>)}
          </div>
        }
      />
      {error && (
        <div role="alert" className="pd-card flex flex-wrap items-center gap-3 p-4 mb-4">
          <span>Delivered orders couldn’t be loaded.</span>
          <button onClick={() => setAttempt((value) => value + 1)} className="pd-btn pd-btn-outline">Retry</button>
        </div>
      )}
      <div className="pd-dashboard-grid">
        <div className="pd-financial-column">
          <RevenueStats orders={orders} loading={loading} unavailable={error} period={selection.label} />
          <MonthlyChart orders={all} loading={loading} unavailable={error} />
        </div>
        <OperationsDesk orders={openOrders} loading={openLoading} unavailable={openError} />
      </div>
      {!error && <div className="mt-4"><PastOrdersTable orders={orders} loading={loading} requested={all.find((order) => order.id === requestedOrder)} /></div>}
    </>
  );
}
