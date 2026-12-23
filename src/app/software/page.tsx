import { Suspense } from "react";
import { SoftwarePage } from "@/views/SoftwarePage";

export default function Page() {
  return <Suspense fallback={<div role="status">Loading enquiries...</div>}><SoftwarePage /></Suspense>;
}
