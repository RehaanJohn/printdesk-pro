import { Suspense } from "react";
import { DashboardPage } from "@/views/DashboardPage";

export default function Page() {
  return <Suspense fallback={<div role="status">Loading studio overview…</div>}><DashboardPage /></Suspense>;
}

