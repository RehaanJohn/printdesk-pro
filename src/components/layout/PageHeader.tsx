"use client";

import { usePathname } from "next/navigation";
import { NAV, isActive } from "./nav";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const path = usePathname();
  const here = NAV.find((n) => isActive(path, n.to));
  return (
    <div className="relative mb-6 pb-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="min-w-0">
          {here && (
            <div className="pd-eyebrow flex items-center gap-2 mb-2">
              <span className="inline-block w-4 h-[2px] rounded-full bg-primary" aria-hidden />
              {here.group}
            </div>
          )}
          <h1 className="text-[26px] sm:text-[32px] font-semibold tracking-[-0.035em] leading-[1.05] bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
            {title}
          </h1>
          {subtitle && <p className="text-[13.5px] text-muted-foreground mt-2 max-w-[72ch] leading-relaxed">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-primary/50 via-white/[0.08] to-transparent" aria-hidden />
    </div>
  );
}
