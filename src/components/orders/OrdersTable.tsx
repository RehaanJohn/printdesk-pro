import { useState } from "react";
import { Trash2, Inbox } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";
import { formatINR } from "@/lib/pricing";

const STATUSES: OrderStatus[] = ["pending", "printing", "done", "cancelled"];

const statusStyle: Record<OrderStatus, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  printing: "bg-primary/15 text-primary border-primary/30",
  done: "bg-success/15 text-success border-success/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

export function OrdersTable({
  orders,
  loading,
  flashIds,
  onUpdateStatus,
  onDelete,
}: {
  orders: Order[];
  loading: boolean;
  flashIds: Set<string>;
  onUpdateStatus: (id: string, s: OrderStatus) => void;
  onDelete: (id: string) => void;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="pd-card p-10 text-center text-sm text-muted-foreground">
        Loading orders…
      </div>
    );
  }

  if (!orders.length) {
    return (
      <div className="pd-card p-12 text-center">
        <div className="size-14 mx-auto rounded-full bg-muted grid place-items-center text-muted-foreground">
          <Inbox className="size-6" />
        </div>
        <div className="mt-4 font-medium">No orders yet</div>
        <div className="text-sm text-muted-foreground mt-1">
          Create your first order using the form above.
        </div>
      </div>
    );
  }

  return (
    <div className="pd-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] font-mono uppercase tracking-wider text-muted-foreground bg-muted/40">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Due</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                className={`border-t border-border ${
                  flashIds.has(o.id) ? "pd-row-flash" : ""
                }`}
              >
                <td className="px-4 py-3 font-medium">{o.customer_name}</td>
                <td className="px-4 py-3 max-w-[260px] truncate">
                  {o.item_description}
                  <div className="text-[11px] font-mono text-muted-foreground">
                    {Number(o.filament_grams)}g · {Number(o.print_hours)}h
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground capitalize">
                  {o.type}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {o.due_date || "—"}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {formatINR(Number(o.final_price))}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={o.status}
                    onChange={(e) =>
                      onUpdateStatus(o.id, e.target.value as OrderStatus)
                    }
                    className={`text-xs font-medium border rounded-md px-2 py-1 capitalize cursor-pointer ${
                      statusStyle[o.status as OrderStatus]
                    }`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => setConfirmId(o.id)}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                    aria-label="Delete order"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmId && (
        <div
          className="fixed inset-0 z-30 bg-foreground/40 grid place-items-center p-4"
          onClick={() => setConfirmId(null)}
        >
          <div
            className="pd-card max-w-sm w-full p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="font-semibold">Delete this order?</div>
            <div className="text-sm text-muted-foreground mt-1">
              This action cannot be undone.
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="pd-btn pd-btn-ghost"
                onClick={() => setConfirmId(null)}
              >
                Cancel
              </button>
              <button
                className="pd-btn pd-btn-danger"
                onClick={() => {
                  onDelete(confirmId);
                  setConfirmId(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
