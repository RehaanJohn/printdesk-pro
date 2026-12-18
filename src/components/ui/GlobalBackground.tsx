"use client";

import { usePathname } from "next/navigation";

export function GlobalBackground() {
  const dashboard = usePathname() === "/dashboard";
  return (
    <div aria-hidden className="pd-workspace-backdrop" data-dashboard={dashboard ? "true" : undefined}>
      <svg
        className="pd-cartography-svg"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Monumental planetary meridian & astrolabe calibration geometry */}
        <g stroke="currentColor" strokeWidth="0.75">
          <circle cx="1160" cy="140" r="340" strokeOpacity="0.45" />
          <circle cx="1160" cy="140" r="460" strokeDasharray="3 9" strokeOpacity="0.35" />
          <circle cx="1160" cy="140" r="620" strokeOpacity="0.22" />
          <circle cx="240" cy="820" r="420" strokeOpacity="0.2" />
          <line x1="700" y1="140" x2="1440" y2="140" strokeOpacity="0.25" />
          <line x1="1160" y1="0" x2="1160" y2="600" strokeOpacity="0.25" />
          <line x1="860" y1="0" x2="1440" y2="580" strokeOpacity="0.16" />
          {/* Precision Vernier crosshair reticles */}
          <path d="M1154 140H1166M1160 134V146" strokeOpacity="0.6" />
          <path d="M820 136V144M1040 137V143M1280 137V143" strokeOpacity="0.45" />
          <polygon points="1160,96 1165,105 1155,105" strokeOpacity="0.45" />
        </g>
      </svg>
    </div>
  );
}
