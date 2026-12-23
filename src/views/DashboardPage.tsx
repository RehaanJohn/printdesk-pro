"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RevenueStats } from "@/components/dashboard/RevenueStats";
import { MonthlyChart } from "@/components/dashboard/MonthlyChart";
import { OperationsDesk } from "@/components/dashboard/OperationsDesk";
import { PastOrdersTable } from "@/components/dashboard/PastOrdersTable";
import { useOrders } from "@/hooks/useOrders";
import { isSoftwareEnquiry } from "@/lib/websiteOrders.mjs";
import type { Order } from "@/lib/types";

const PERIODS = [
  { key: "30", label: "30 days", days: 30 },
  { key: "90", label: "90 days", days: 90 },
  { key: "ytd", label: "This year", days: -1 },
  { key: "all", label: "All time", days: 0 },
] as const;

export function DashboardPage() {
  const { getDeliveredOrders, orders: allOpenOrders, loading: openLoading, loadError: openError } = useOrders();
  const openOrders = useMemo(() => allOpenOrders.filter((order) => !isSoftwareEnquiry(order)), [allOpenOrders]);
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
    getDeliveredOrders().then((orders) => { if (current) setAll(orders.filter((order) => !isSoftwareEnquiry(order))); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [getDeliveredOrders, attempt]);

  const from = useMemo(() => {
    if (selection.days === 0) return null;
    return selection.days === -1
      ? new Date(new Date().getFullYear(), 0, 1)
      : new Date(Date.now() - selection.days * 864e5);
  }, [selection]);

  const orders = useMemo(() => from ? all.filter((order) => new Date(order.updated_at) >= from) : all, [all, from]);

  return (
    <div className="df-dashboard">
      <header className="df-dashboard-heading">
        <div>
          <span className="pd-official-mark df-mobile-brand" role="img" aria-label="DreamForge" />
          <h1>Studio overview</h1>
        </div>
      </header>
      {error && (
        <div role="alert" className="pd-card flex flex-wrap items-center gap-3 p-4 mb-4">
          <span>Delivered orders couldn’t be loaded.</span>
          <button onClick={() => setAttempt((value) => value + 1)} className="pd-btn pd-btn-outline">Retry</button>
        </div>
      )}
      <div className="df-workbench">
        <section className="df-module df-operational-module" aria-label="Production and orders">
          <header className="df-module-heading"><h2>Production and orders</h2></header>
          <OperationsDesk orders={openOrders} loading={openLoading} unavailable={openError} />
        </section>
        <div className="df-finance-column">
          <section className="df-module df-finance-module" aria-label="Financial overview">
            <header className="df-module-heading">
              <h2>Print financial overview</h2>
              <div className="df-dashboard-controls">
                <div className="pd-segmented df-period" role="group" aria-label="Revenue period" style={{ "--period-index": PERIODS.findIndex(({ key }) => key === period) } as React.CSSProperties}>
                  <span aria-hidden className="df-period-indicator" />
                  {PERIODS.map(({ key, label }) => <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}>{label}</button>)}
                </div>
              </div>
            </header>
            <RevenueStats orders={orders} loading={loading} unavailable={error} period={selection.label} />
            <MonthlyChart orders={orders} from={from} period={selection.label} loading={loading} unavailable={error} />
          </section>
          {!error && <PastOrdersTable orders={orders} loading={loading} requested={all.find((order) => order.id === requestedOrder)} />}
        </div>
      </div>
    </div>
  );
}
