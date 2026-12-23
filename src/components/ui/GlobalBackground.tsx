"use client";

import { usePathname } from "next/navigation";

export function GlobalBackground() {
  const dashboard = usePathname() === "/dashboard";
  return <div aria-hidden className="pd-workspace-backdrop" data-dashboard={dashboard ? "true" : undefined} />;
}
