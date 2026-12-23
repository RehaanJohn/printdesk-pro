"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderCard } from "@/components/orders/OrderCard";
import { OrderInspection } from "@/components/orders/OrderInspection";
import { useOrders } from "@/hooks/useOrders";
import type { Order, OrderStatus } from "@/lib/types";
import { Minimize2, Maximize2, Package, Plus, Printer, Search, Truck, X } from "lucide-react";
import { DragDropContext, Droppable, DropResult } from "@hello-pangea/dnd";
import Link from "next/link";
import { formatINR } from "@/lib/pricing";
import { isSoftwareEnquiry, isWebsiteOrder } from "@/lib/websiteOrders.mjs";
import { useShop } from "@/hooks/useShop";
import { type ShopOrder } from "@/lib/batsy";
import { queueFromRows, schedule } from "@/lib/schedule";
import { SuggestedOrder } from "@/components/orders/SuggestedOrder";

type Col = "pending" | "printing" | "ready_for_delivery";

const COLS: { id: Col; title: string; tab: string; empty: string; hint: string; icon: typeof Package; bar: string; tint: string; text: string }[] = [
  { id: "pending", title: "Pending", tab: "Pending", empty: "Nothing waiting", hint: "New orders land here", icon: Package, bar: "bg-brass", tint: "bg-primary/[0.05] ring-primary/35", text: "text-primary" },
  { id: "printing", title: "Printing", tab: "Printing", empty: "Printer is free", hint: "Drag an order here to start it", icon: Printer, bar: "bg-holo", tint: "bg-holo/[0.06] ring-holo/40", text: "text-holo" },
  { id: "ready_for_delivery", title: "Ready to deliver", tab: "Ready", empty: "Nothing to hand over", hint: "Finished prints move here", icon: Truck, bar: "bg-success", tint: "bg-success/[0.05] ring-success/35", text: "text-success" },
];

const hoursOf = (os: Order[]) => os.reduce((t, o) => t + (Number(o.print_hours) || 0), 0);

export function QueuePage() {
  const board = useOrders();
  const { orders: allOrders, loading, updateStatus, applyQueueOrder, flashIds } = board;
  const orders = useMemo(() => allOrders.filter((order) => !isSoftwareEnquiry(order)), [allOrders]);
  const [compact, setCompact] = useState(false);
  const [source, setSource] = useState<"all" | "website" | "manual">("all");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Col>("pending"); // phones show one column at a time
  const requested = useSearchParams().get("order");
  const [inspected, setInspected] = useState<string>();
  const detail = orders.find((order) => order.id === (inspected ?? requested) && order.status !== "cancelled");
  const hasWebsite = orders.some(order => order.status === "pending" && isWebsiteOrder(order));
  const { data: slicer } = useShop<{ orders: ShopOrder[] }>(hasWebsite ? "orders?status=quote,confirmed" : null, 10000);
  const linked = new Map((slicer?.orders ?? []).filter(order => order.external_id).map(order => [order.external_id, order]));

  // Pending in its saved order (queue_position, then oldest first), and the schedule's suggestion for it.
  const pendingAll = useMemo(() => orders.filter((o) => o.status === "pending").sort((a, b) =>
    (a.queue_position ?? Infinity) - (b.queue_position ?? Infinity) || a.created_at.localeCompare(b.created_at)), [orders]);
  const plan = useMemo(() => {
    const slots = schedule(queueFromRows([...orders.filter((o) => o.status === "printing"), ...pendingAll] as unknown as Record<string, unknown>[]));
    return new Map(slots.map((s) => [s.id, s]));
  }, [orders, pendingAll]);
  const suggested = useMemo(() => [...plan.values()].map((s) => s.id).filter((id) => pendingAll.some((o) => o.id === id))
    .concat(pendingAll.filter((o) => !plan.has(o.id)).map((o) => o.id)), [plan, pendingAll]); // (outsourced ones keep the end)

  const by = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hit = (o: Order) =>
      !needle || [o.customer_name, o.item_description, o.notes, o.type, o.outsourced_vendor].some((v) => v?.toLowerCase().includes(needle));
    const pick = (s: Col) => (s === "pending" ? pendingAll : orders).filter((o) => o.status === s && hit(o) && (source === "all" || (source === "website") === isWebsiteOrder(o)));
    return { pending: pick("pending"), printing: pick("printing"), ready_for_delivery: pick("ready_for_delivery") } as Record<Col, Order[]>;
  }, [orders, pendingAll, q, source]);

  const count = (s: Col) => orders.filter((o) => o.status === s);
  const open = orders.filter((o) => COLS.some((c) => c.id === o.status));
  const today = new Date(new Date().toDateString());
  const overdue = open.filter((o) => o.due_date && new Date(o.due_date) < today).length;

  const onDragEnd = async ({ destination, source, draggableId }: DropResult) => {
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    if (!COLS.some((c) => c.id === destination.droppableId)) return;
    if (destination.droppableId === "pending" && source.droppableId === "pending") {  // reorder the queue by hand
      const shown = by.pending.map((o) => o.id);
      const [moved] = shown.splice(source.index, 1);
      shown.splice(destination.index, 0, moved);
      const hidden = pendingAll.map((o) => o.id).filter((id) => !shown.includes(id)); // filtered out: keep them after
      await applyQueueOrder([...shown, ...hidden]);
      return;
    }
    await updateStatus(draggableId, destination.droppableId as OrderStatus);
  };

  return (
    <>
      <PageHeader
        title="Queue"
        subtitle="Every open order from waiting to handed over. Drag a card to move it or reorder Pending, or use its buttons."
        actions={
          <Link href="/orders" className="pd-btn pd-btn-primary">
            <Plus /> New order
          </Link>
        }
      />

      {/* the strip: what's on the floor right now */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-sm overflow-hidden border border-border bg-border mb-4">
        <Fig label="Waiting" value={count("pending").length} sub={`${hoursOf(count("pending")).toFixed(1)} h recorded · ${count("pending").filter(o => isWebsiteOrder(o) && !o.print_hours).length} awaiting estimate`} tone="text-foreground" />
        <Fig label="On the printer" value={count("printing").length} sub="right now" tone="text-holo" />
        <Fig label="To deliver" value={count("ready_for_delivery").length} sub={overdue ? `${overdue} open past due` : "nothing past due"} tone={overdue ? "text-rose-300" : "text-success"} />
        <Fig label="Open value" value={formatINR(open.reduce((t, o) => t + (Number(o.quoted_price) || 0), 0))} sub={`${open.filter(o => isWebsiteOrder(o) && !o.quoted_price).length} website requests awaiting price`} tone="text-primary" />
      </div>
      <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Order source">
        {([["all", "All orders"], ["website", "Website requests"], ["manual", "Other orders"]] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={source === value} className={`pd-btn ${source === value ? "pd-btn-primary" : "pd-btn-outline"}`} onClick={() => setSource(value)}>{label}</button>
        ))}
      </div>

      {!loading && <SuggestedOrder current={pendingAll} suggested={suggested} plan={plan} onApply={() => applyQueueOrder(suggested)} />}

      {/* tools */}
      <div className="flex items-center gap-2 mb-4">
        <label className="relative flex-1 max-w-md">
          <span className="sr-only">Filter orders</span>
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by customer, item, note…" className="pd-input pl-9 pr-9" />
          {q && (
            <button onClick={() => setQ("")} className="absolute right-1 top-1/2 -translate-y-1/2 size-7 grid place-items-center text-muted-foreground hover:text-foreground" aria-label="Clear filter">
              <X className="size-4" />
            </button>
          )}
        </label>
        <button type="button" onClick={() => setCompact(!compact)} className="pd-btn pd-btn-ghost ml-auto" aria-pressed={compact}>
          {compact ? <Maximize2 /> : <Minimize2 />}
          <span className="hidden sm:inline">{compact ? "Full cards" : "Compact"}</span>
        </button>
      </div>

      {/* phone: one column at a time */}
      <div className="lg:hidden grid grid-cols-3 gap-1 p-1 rounded-sm border border-border bg-card mb-3" role="tablist" aria-label="Queue columns">
        {COLS.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={tab === c.id}
            onClick={() => setTab(c.id)}
            className={`h-10 rounded-xs text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${tab === c.id ? "bg-raised text-foreground border border-line" : "text-muted-foreground"}`}
          >
            <span className={`size-1.5 rotate-45 ${c.bar}`} aria-hidden />
            {c.tab}
            <span className="font-mono text-muted-foreground">{by[c.id].length}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid lg:grid-cols-3 gap-4">
          {COLS.map((c) => (
            <div key={c.id} className={`pd-card h-72 animate-pulse ${tab === c.id ? "" : "hidden lg:block"}`} />
          ))}
        </div>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {COLS.map((c) => (
              <section key={c.id} className={`pd-card overflow-hidden ${tab === c.id ? "" : "hidden lg:block"}`} aria-label={c.title}>
                <div className={`h-0.5 ${c.bar}`} aria-hidden />
                <header className="pd-module-heading px-4 min-h-13">
                  <c.icon className={`size-4 ${c.text}`} />
                  <h2 className="pd-panel-title">{c.title}</h2>
                  <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">
                    {by[c.id].length}
                    {c.id === "pending" && by[c.id].length > 0 && <span className="text-muted-foreground/70"> · {hoursOf(by[c.id]).toFixed(1)}h</span>}
                  </span>
                </header>
                <Droppable droppableId={c.id}>
                  {(provided, snap) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`p-2.5 min-h-56 lg:min-h-[calc(100dvh-24rem)] lg:max-h-[calc(100dvh-20rem)] lg:overflow-y-auto transition-colors ${snap.isDraggingOver ? `${c.tint} ring-1 ring-inset` : ""}`}
                    >
                      {by[c.id].length === 0 && !snap.isDraggingOver && (
                        <div className="flex flex-col items-center justify-center h-44 rounded-sm border border-dashed border-line text-center px-4">
                          <c.icon className="size-6 mb-2 text-brass/65" />
                          <p className="font-display text-xs font-semibold uppercase tracking-[0.12em]">{q ? "No match here" : c.empty}</p>
                          <p className="text-xs text-muted-foreground mt-1">{q ? "Try another word" : c.hint}</p>
                        </div>
                      )}
                      {by[c.id].map((order, index) => (
                        <OrderCard key={order.id} order={order} actions={board} index={index} flash={flashIds.has(order.id)} forceCollapsed={compact} onInspect={() => setInspected(order.id)} slicerOrder={linked.get(order.id)} plan={c.id === "printing" || c.id === "pending" ? plan.get(order.id) : undefined} />
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </section>
            ))}
          </div>
        </DragDropContext>
      )}
      <OrderInspection order={detail} slicerOrder={detail ? linked.get(detail.id) : undefined} onClose={() => {
        setInspected(undefined);
        if (requested) {
          const url = new URL(window.location.href);
          url.searchParams.delete("order");
          window.history.replaceState(null, "", url);
        }
      }} />
    </>
  );
}

function Fig({ label, value, sub, tone = "text-foreground" }: { label: string; value: React.ReactNode; sub: string; tone?: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <div className="pd-eyebrow">{label}</div>
      <div className={`mt-1 text-xl font-semibold font-mono tabular-nums tracking-tight ${tone}`}>{value}</div>
      <div className="text-[11px] text-muted-foreground mt-0.5">{sub}</div>
    </div>
  );
}
