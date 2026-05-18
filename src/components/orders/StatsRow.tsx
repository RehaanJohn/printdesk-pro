import { Activity, CheckCircle2, Clock, Printer } from "lucide-react";
import type { Order } from "@/lib/types";

export function StatsRow({ orders }: { orders: Order[] }) {
  const total = orders.length;
  const pending = orders.filter((o) => o.status === "pending").length;
  const printing = orders.filter((o) => o.status === "printing").length;
  const ready = orders.filter((o) => o.status === "ready_for_delivery").length;

  const stats = [
    {
      label: "Total Orders",
      value: total,
      icon: Activity,
      color: "text-foreground",
      dot: "bg-foreground/60",
    },
    { label: "Pending", value: pending, icon: Clock, color: "text-warning", dot: "bg-warning" },
    { label: "Printing", value: printing, icon: Printer, color: "text-primary", dot: "bg-primary" },
    {
      label: "Ready",
      value: ready,
      icon: CheckCircle2,
      color: "text-success",
      dot: "bg-success",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div key={s.label} className="pd-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                {s.label}
              </span>
              <span className={`size-2 rounded-full ${s.dot}`} />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <span className={`font-mono text-3xl font-medium ${s.color}`}>
                {String(s.value).padStart(2, "0")}
              </span>
              <Icon className="size-5 text-muted-foreground" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
