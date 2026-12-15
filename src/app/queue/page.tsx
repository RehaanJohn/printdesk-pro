import { Suspense } from "react";
import { QueuePage } from "@/views/QueuePage";

export default function Page() {
  return <Suspense fallback={<div role="status">Loading queue…</div>}><QueuePage /></Suspense>;
}

