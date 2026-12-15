import { Suspense } from "react";
import { CMSPage } from "@/views/CMSPage";

export default function Page() {
  return <Suspense fallback={<div role="status">Loading website catalog…</div>}><CMSPage /></Suspense>;
}
