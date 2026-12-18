"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { RecordSheet } from "@/components/layout/RecordSheet";
import { rememberRecord } from "@/components/layout/recentRecords";
import { formatINR } from "@/lib/pricing";
import type { Order, OrderStatus } from "@/lib/types";
import { websiteRequest, websiteProduction } from "@/lib/websiteOrders.mjs";
import type { ShopOrder } from "@/lib/batsy";
import { WebsiteOrderDetails } from "./WebsiteOrderDetails";

const statuses: Record<OrderStatus, string> = {
  pending: "Pending",
  printing: "Printing",
  ready_for_delivery: "Ready to deliver",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const dateLabel = (value: string) => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" });

export function OrderInspection({ order, onClose, slicerOrder }: { order?: Order; onClose: () => void; slicerOrder?: ShopOrder }) {
  const { me } = useAuth();
  const login = me?.login;

  useEffect(() => {
    if (!order || !login) return;
    const path = order.status === "delivered" ? "/dashboard" : "/queue";
    rememberRecord(login, {
      href: `${path}?order=${encodeURIComponent(order.id)}`,
      label: order.item_description || order.customer_name,
      detail: order.customer_name,
    });
  }, [login, order]);

  if (!order) return null;
  const request = websiteRequest(order);
  const production = websiteProduction(order, slicerOrder);
  const fields = [
    ["Status", statuses[order.status]],
    ["Quoted price", request && !Number(order.quoted_price) ? "Pending review" : formatINR(Number(order.quoted_price) || 0)],
    ["Production cost", formatINR(Number(order.production_cost) || 0)],
    ["Print time", request && !production.hours ? "Pending" : `${Number(production.hours.toFixed(2))} h`],
    ["Material", request && !production.grams ? "Pending" : `${Number(production.grams.toFixed(2))} g`],
    ["Due date", order.due_date ? dateLabel(order.due_date) : "No due date"],
    ["Created", dateLabel(order.created_at)],
    ["Last updated", dateLabel(order.updated_at)],
  ];
  const contact = [order.customer_phone, order.customer_email, order.delivery_address].filter(Boolean);

  return (
    <RecordSheet open onOpenChange={(open) => { if (!open) onClose(); }} title={request ? "Website request" : order.item_description || "Order details"} description={order.customer_name}>
      <dl className="pd-inspection-fields">
        {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {request && production.source && production.source !== "Recorded" && <p className="mt-2 text-xs text-muted-foreground">{production.source} for known model work.</p>}
      {request && production.modelQuote !== undefined && !Number(order.quoted_price) && <p className="mt-2 text-sm">Slicer quote {formatINR(production.modelQuote)} for model production.</p>}
      {contact.length > 0 && <section className="mt-6"><h3 className="text-base font-semibold mb-2">Customer details</h3>{contact.map((value) => <p key={value} className="text-muted-foreground break-words">{value}</p>)}</section>}
      {request ? <section className="mt-6"><WebsiteOrderDetails order={order} /></section> : order.notes && <section className="mt-6"><h3 className="text-base font-semibold mb-2">Order notes</h3><p className="whitespace-pre-wrap break-words text-muted-foreground">{order.notes}</p></section>}
      {!!order.failed_prints?.length && (
        <section className="mt-6">
          <h3 className="text-base font-semibold mb-2">Failed prints</h3>
          <ul className="divide-y divide-border">
            {order.failed_prints.map((failure, index) => <li key={`${failure.date}-${index}`} className="py-2 flex flex-wrap justify-between gap-2 tabular-nums"><span>{dateLabel(failure.date)}</span><span>{failure.filament_wasted} g · {failure.hours_wasted} h · {formatINR(failure.cost)}</span></li>)}
          </ul>
        </section>
      )}
    </RecordSheet>
  );
}
