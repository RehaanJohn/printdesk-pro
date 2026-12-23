import { useState } from "react";
import { Order } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { 
  Clock, 
  Package, 
  Truck, 
  Trash2, 
  AlertTriangle, 
  Play, 
  GripVertical,
  Check,
  ChevronUp,
  ChevronDown,
  Building2,
  Globe,
  Phone,
  Mail,
  MapPin,
  ArrowUpRight,
  IndianRupee
} from "lucide-react";
import type { useOrders } from "@/hooks/useOrders";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice } from "@/lib/pricing";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Draggable } from "@hello-pangea/dnd";
import Link from "next/link";
import { Cpu } from "lucide-react";
import { websiteRequest, isWebsiteOrder, websiteProduction } from "@/lib/websiteOrders.mjs";
import { WebsiteOrderDetails } from "./WebsiteOrderDetails";
import { type ShopOrder } from "@/lib/batsy";
import { formatINR } from "@/lib/pricing";
import { PriceDialog } from "./PriceDialog";
import { prettyDay, type Slot } from "@/lib/schedule";

interface OrderCardProps {
  order: Order;
  /** The board's own actions, so a change made here moves the card on the board at once. */
  actions: Pick<ReturnType<typeof useOrders>, "remove" | "updateStatus" | "updatePrice" | "markDelivered" | "logFailedPrint">;
  index: number;
  flash?: boolean;
  forceCollapsed?: boolean;
  onInspect?: () => void;
  slicerOrder?: ShopOrder;
  plan?: Slot; // where the schedule puts it: ready date, and whether it would miss its date
}


export function OrderCard({
  order,
  actions,
  index,
  flash,
  forceCollapsed = false,
  onInspect,
  slicerOrder,
  plan,
}: OrderCardProps) {
  const { remove, updateStatus, updatePrice, markDelivered, logFailedPrint } = actions;
  const [priceOpen, setPriceOpen] = useState(false);
  const { rates } = usePricingRates();
  
  const [isCollapsed, setIsCollapsed] = useState(() => isWebsiteOrder(order));
  const [failOpen, setFailOpen] = useState(false);
  const [wastedGrams, setWastedGrams] = useState("");
  const [wastedHours, setWastedHours] = useState("");
  const [loggingFailure, setLoggingFailure] = useState(false);

  const effectiveCollapsed = forceCollapsed || isCollapsed;
  const request = websiteRequest(order);
  const { grams, hours, modelQuote, source: measurementSource } = websiteProduction(order, slicerOrder);
  const websiteEstimate = request?.hasEstimate ? request.estimateTotal : undefined;
  const priceLabel = Number(order.quoted_price) || !request ? formatINR(Number(order.quoted_price) || 0)
    : modelQuote !== undefined ? `${formatINR(modelQuote)} models`
    : websiteEstimate !== undefined ? `${formatINR(websiteEstimate)} ${request?.completeModelEstimate ? "est." : "known"}` : "Quote pending";

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Delete order for ${order.customer_name}?`)) {
      await remove(order.id);
    }
  };

  const handleStartPrint = async () => {
    await updateStatus(order.id, "printing");
  };

  const handleFinishPrint = async () => {
    await updateStatus(order.id, "ready_for_delivery");
  };

  const handleDeliver = async () => {
    await markDelivered(order.id);
  };

  const handleLogFailure = async (e: React.FormEvent) => {
    e.preventDefault();
    const g = parseFloat(wastedGrams);
    const h = parseFloat(wastedHours);
    if (isNaN(g) || isNaN(h)) return;

    setLoggingFailure(true);
    try {
      const breakdown = calculatePrice({ filament_grams: g, print_hours: h }, rates);
      await logFailedPrint(order.id, g, h, breakdown.production_cost);
      setFailOpen(false);
      setWastedGrams("");
      setWastedHours("");
    } finally {
      setLoggingFailure(false);
    }
  };

  // Profit margin and how close the due date is
  const profit = order.quoted_price - order.production_cost;
  const marginPct = order.quoted_price > 0 ? (profit / order.quoted_price) * 100 : 0;
  const daysLeft = order.due_date ? Math.round((new Date(order.due_date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5) : null;
  const due =
    daysLeft === null ? null
    : daysLeft < 0 ? { text: `${-daysLeft}d late`, cls: "text-rose-300 bg-rose-500/15 border border-rose-500/35" }
    : daysLeft === 0 ? { text: "Due today", cls: "text-warning bg-warning/12 border border-warning/35" }
    : daysLeft === 1 ? { text: "Tomorrow", cls: "text-primary bg-primary/10 border border-primary/30" }
    : { text: format(new Date(order.due_date!), "MMM d"), cls: "text-muted-foreground bg-card border border-border" };
  const fails = order.failed_prints || [];

  return (
    <>
    <Draggable draggableId={order.id} index={index}>
      {(provided, snapshot) => (
        <div ref={provided.innerRef} {...provided.draggableProps} className="mb-2 group">
          <div
            className={[
              "rounded-sm border bg-raised transition-[border-color,box-shadow,transform] duration-150",
              snapshot.isDragging ? "border-primary shadow-[0_18px_44px_-8px_rgb(3_2_1/0.85)]" : "border-border hover:border-line",
              flash ? "pd-row-flash border-primary/60" : "",
            ].join(" ")}
          >
            {/* the line you scan */}
            <div className="flex items-start gap-1.5 p-2.5 pb-2">
              <div
                {...provided.dragHandleProps}
                className="mt-0.5 -ml-1 p-1 rounded text-gray-600 group-hover:text-muted-foreground hover:bg-accent cursor-grab active:cursor-grabbing shrink-0"
                title="Drag to move"
                aria-label={`Move ${order.customer_name}'s order`}
              >
                <GripVertical className="size-4" />
              </div>
              <button type="button" onClick={() => setIsCollapsed(!isCollapsed)} disabled={forceCollapsed} className="flex-1 min-w-0 text-left" aria-expanded={!effectiveCollapsed}>
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="font-semibold text-[13px] truncate">{order.customer_name}</h3>
                  {order.is_outsourced && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-card border border-line px-1.5 py-px rounded-xs shrink-0" title="Outsourced">
                      <Building2 className="size-3" />
                      {order.outsourced_vendor || "Outsourced"}
                    </span>
                  )}
                  {request && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-holo bg-holo/10 border border-holo/30 px-1.5 py-px rounded-xs shrink-0" title="Quote from the website">
                      <Globe className="size-3" />
                      Website
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{request?.items.length ? `${request.items[0].quantity} × ${request.items[0].title}${request.items.length > 1 ? ` + ${request.items.length - 1} more` : ""}` : order.item_description}</p>
                {!!request?.modelItems.length && <p className="text-[11px] text-muted-foreground mt-0.5">{request.modelItems.length} model file{request.modelItems.length === 1 ? "" : "s"}</p>}
              </button>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <button type="button" onClick={() => setPriceOpen(true)} title="Set the price" aria-label={`Set the price for ${order.customer_name}'s order (now ${priceLabel})`}
                  className={`text-[13px] font-mono font-semibold tabular-nums text-right rounded-xs px-1 -mx-1 hover:bg-accent hover:text-primary underline-offset-4 decoration-dotted ${Number(order.quoted_price) ? "" : "underline text-warning"}`}>
                  {priceLabel}
                </button>
                <button type="button" className="pd-icon-button size-7" onClick={() => setIsCollapsed(!isCollapsed)} disabled={forceCollapsed}
                  aria-label={effectiveCollapsed ? "Expand order" : "Minimize order"} aria-expanded={!effectiveCollapsed}>
                {effectiveCollapsed ? (
                  <ChevronDown className="size-3.5 text-gray-600" aria-hidden />
                ) : (
                  <ChevronUp className="size-3.5 text-gray-600" aria-hidden />
                )}
                </button>
              </div>
              {onInspect && (
                <button type="button" className="pd-icon-button size-7 shrink-0" onClick={onInspect} aria-label={`Inspect order for ${order.customer_name}`}>
                  <ArrowUpRight size={14} aria-hidden />
                </button>
              )}
            </div>

            {/* the facts, always visible */}
            <div className="flex flex-wrap items-center gap-2 px-2.5 pb-2.5 text-[11px] font-mono tabular-nums text-muted-foreground">
              <span className="flex items-center gap-1"><Package className="size-3" />{request && !grams ? "Material pending" : `${Number(grams.toFixed(1))}g`}</span>
              <span className="flex items-center gap-1"><Clock className="size-3" />{request && !hours ? "Time pending" : `${Number(hours.toFixed(2))}h`}</span>
              {request && measurementSource && measurementSource !== "Recorded" && <span>{measurementSource}</span>}
              {fails.length > 0 && (
                <span className="flex items-center gap-1 text-rose-300" title={`${fails.length} failed print(s)`}><AlertTriangle className="size-3" />{fails.length}</span>
              )}
              {order.earliest_date && <span title="Customer asked us not to deliver before this">from {prettyDay(order.earliest_date)}</span>}
              {plan && <span className={plan.late ? "text-rose-300 font-semibold" : ""} title={plan.hard ? "Ready date by the queue, against the customer's date" : "Ready date by the queue"}>{plan.late ? "At risk · " : ""}ready ~{prettyDay(plan.ready)}</span>}
              {due && <span className={`ml-auto px-1.5 py-0.5 rounded-xs font-display text-[10px] uppercase tracking-[0.08em] font-semibold ${due.cls}`}>{due.text}</span>}
            </div>

            {!effectiveCollapsed && (
              <div className="border-t border-border px-2.5 py-2.5 space-y-2.5 pd-fade-in">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="px-1.5 py-0.5 rounded-xs bg-card border border-border font-display text-[10px] uppercase tracking-[0.1em] text-muted-foreground">{request ? "Website request" : order.type}</span>
                  {marginPct !== 0 && (
                    <span className={`ml-auto font-mono font-semibold px-1.5 py-0.5 rounded-xs border ${marginPct >= 0 ? "bg-success/12 text-success border-success/30" : "bg-rose-500/15 text-rose-300 border-rose-500/35"}`}>
                      {marginPct >= 0 ? "+" : ""}
                      {marginPct.toFixed(0)}% margin
                    </span>
                  )}
                </div>

                {request ? <WebsiteOrderDetails order={order} /> : order.notes && <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap break-words rounded-xs border border-border bg-card/70 px-2.5 py-2">{order.notes}</p>}

                {(order.customer_phone || order.customer_email || order.delivery_address) && (
                  <div className="text-xs text-muted-foreground space-y-1">
                    {order.customer_phone && (
                      <a href={`tel:${order.customer_phone}`} className="flex items-center gap-2 hover:text-foreground"><Phone className="size-3.5" />{order.customer_phone}</a>
                    )}
                    {order.customer_email && (
                      <a href={`mailto:${order.customer_email}`} className="flex items-center gap-2 hover:text-foreground truncate"><Mail className="size-3.5" />{order.customer_email}</a>
                    )}
                    {order.delivery_address && (
                      <div className="flex items-start gap-2"><MapPin className="size-3.5 shrink-0 mt-0.5" /><span className="leading-snug">{order.delivery_address}</span></div>
                    )}
                  </div>
                )}

                {fails.length > 0 && (
                  <div className="rounded border border-rose-500/25 bg-rose-500/[0.06] px-2 py-1.5 text-[11px] font-mono text-rose-300">
                    {fails.length} failed · {fails.reduce((t, f) => t + f.filament_wasted, 0)}g wasted · ₹{fails.reduce((t, f) => t + f.cost, 0).toFixed(0)} lost
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-0.5">
                  {order.status === "pending" && (
                    <>
                      <Button size="sm" variant={request?.modelItems.length ? "outline" : "default"} onClick={handleStartPrint} className="flex-1 h-8 text-xs">
                        <Play className="fill-current" />
                        Start print
                      </Button>
                      <Button asChild size="sm" variant={request?.modelItems.length ? "default" : "outline"} className="h-8 text-xs" title="Open the slicer to review models and prices">
                        <Link href={`/slicer/link?id=${order.id}`}>
                          <Cpu />
                          {request ? "Slice & price" : "Slice"}
                        </Link>
                      </Button>
                    </>
                  )}

                  {order.status === "printing" && (
                    <>
                      <Button size="sm" onClick={handleFinishPrint} className="flex-1 h-8 text-xs">
                        <Check />
                        Finish print
                      </Button>

                      <Dialog open={failOpen} onOpenChange={setFailOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline" className="h-8 text-xs text-rose-300 hover:border-rose-500/50">
                            <AlertTriangle />
                            Failed
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[400px]">
                          <form onSubmit={handleLogFailure}>
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2 text-rose-300">
                                <AlertTriangle className="size-5" /> Log a failed print
                              </DialogTitle>
                              <DialogDescription className="text-xs">
                                The wasted filament and hours come off this order&apos;s profit.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="grid grid-cols-2 gap-3 py-4">
                              <div>
                                <Label htmlFor={`g-${order.id}`} className="pd-label">Filament wasted (g)</Label>
                                <Input id={`g-${order.id}`} type="number" min="0" step="0.1" value={wastedGrams} onChange={(e) => setWastedGrams(e.target.value)} className="font-mono" placeholder="45" required autoFocus />
                              </div>
                              <div>
                                <Label htmlFor={`h-${order.id}`} className="pd-label">Hours wasted</Label>
                                <Input id={`h-${order.id}`} type="number" min="0" step="0.1" value={wastedHours} onChange={(e) => setWastedHours(e.target.value)} className="font-mono" placeholder="2.0" required />
                              </div>
                            </div>
                            <DialogFooter>
                              <Button type="button" variant="outline" onClick={() => setFailOpen(false)}>Keep it</Button>
                              <Button type="submit" variant="destructive" disabled={loggingFailure}>
                                {loggingFailure ? "Logging…" : "Log the failure"}
                              </Button>
                            </DialogFooter>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </>
                  )}

                  {order.status === "ready_for_delivery" && (
                    <Button size="sm" onClick={handleDeliver} className="flex-1 h-8 text-xs">
                      <Truck />
                      Mark delivered
                    </Button>
                  )}

                  <Button size="sm" variant="outline" onClick={() => setPriceOpen(true)} className="h-8 text-xs" title="Type the price you quoted">
                    <IndianRupee />
                    {Number(order.quoted_price) ? "Edit price" : "Set price"}
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleDelete}
                    className="h-8 w-8 p-0 ml-auto hover:text-rose-300 hover:bg-rose-500/10"
                    title="Delete order"
                    aria-label={`Delete ${order.customer_name}'s order`}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
    <PriceDialog open={priceOpen} onOpenChange={setPriceOpen} customer={order.customer_name} current={Number(order.quoted_price) || 0}
      suggestions={[
        ...(modelQuote !== undefined ? [{ label: "Batsy's slice", value: modelQuote }] : []),
        ...(websiteEstimate !== undefined ? [{ label: request?.completeModelEstimate ? "Website estimate" : "Known items", value: websiteEstimate }] : []),
      ]}
      onSave={(price) => updatePrice(order.id, price)} />
    </>
  );
}
