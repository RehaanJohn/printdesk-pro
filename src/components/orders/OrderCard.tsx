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
  ArrowUpRight
} from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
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

interface OrderCardProps {
  order: Order;
  index: number;
  flash?: boolean;
  forceCollapsed?: boolean;
  onInspect?: () => void;
}


export function OrderCard({
  order,
  index,
  flash,
  forceCollapsed = false,
  onInspect,
}: OrderCardProps) {
  const { remove, updateStatus, markDelivered, logFailedPrint } = useOrders();
  const { rates } = usePricingRates();
  
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [failOpen, setFailOpen] = useState(false);
  const [wastedGrams, setWastedGrams] = useState("");
  const [wastedHours, setWastedHours] = useState("");
  const [loggingFailure, setLoggingFailure] = useState(false);

  const effectiveCollapsed = forceCollapsed || isCollapsed;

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
    : daysLeft < 0 ? { text: `${-daysLeft}d late`, cls: "text-rose-300 bg-rose-500/15" }
    : daysLeft === 0 ? { text: "Due today", cls: "text-amber-300 bg-amber-500/15" }
    : daysLeft === 1 ? { text: "Tomorrow", cls: "text-amber-300 bg-amber-500/10" }
    : { text: format(new Date(order.due_date!), "MMM d"), cls: "text-muted-foreground bg-raised" };
  const fails = order.failed_prints || [];

  return (
    <Draggable draggableId={order.id} index={index}>
      {(provided, snapshot) => (
        <div ref={provided.innerRef} {...provided.draggableProps} className="mb-2 group">
          <div
            className={[
              "rounded-md border bg-raised transition-[border-color,box-shadow,transform] duration-150",
              snapshot.isDragging ? "border-primary shadow-[0_16px_40px_-8px_rgba(0,0,0,0.8)]" : "border-border hover:border-line hover:-translate-y-px",
              flash ? "pd-row-flash border-emerald-500/60" : "",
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
              <button type="button" onClick={() => setIsCollapsed(!isCollapsed)} className="flex-1 min-w-0 text-left" aria-expanded={!effectiveCollapsed}>
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="font-semibold text-[13px] truncate">{order.customer_name}</h3>
                  {order.is_outsourced && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-sky-300 bg-sky-500/10 px-1.5 rounded shrink-0" title="Outsourced">
                      <Building2 className="size-3" />
                      {order.outsourced_vendor || "Outsourced"}
                    </span>
                  )}
                  {order.order_mode === "website_quote" && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 bg-emerald-500/10 px-1.5 rounded shrink-0" title="Quote from the website">
                      <Globe className="size-3" />
                      Web
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{order.item_description}</p>
              </button>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-[13px] font-mono font-semibold tabular-nums">₹{Number(order.quoted_price).toLocaleString("en-IN")}</span>
                {effectiveCollapsed ? (
                  <ChevronDown className="size-3.5 text-gray-600" aria-hidden />
                ) : (
                  <ChevronUp className="size-3.5 text-gray-600" aria-hidden />
                )}
              </div>
              {onInspect && (
                <button type="button" className="pd-icon-button size-7 shrink-0" onClick={onInspect} aria-label={`Inspect order for ${order.customer_name}`}>
                  <ArrowUpRight size={14} aria-hidden />
                </button>
              )}
            </div>

            {/* the facts, always visible */}
            <div className="flex items-center gap-3 px-2.5 pb-2.5 text-[11px] font-mono tabular-nums text-muted-foreground">
              <span className="flex items-center gap-1"><Package className="size-3" />{order.filament_grams}g</span>
              <span className="flex items-center gap-1"><Clock className="size-3" />{order.print_hours}h</span>
              {fails.length > 0 && (
                <span className="flex items-center gap-1 text-rose-300" title={`${fails.length} failed print(s)`}><AlertTriangle className="size-3" />{fails.length}</span>
              )}
              {due && <span className={`ml-auto px-1.5 py-0.5 rounded font-sans font-medium ${due.cls}`}>{due.text}</span>}
            </div>

            {!effectiveCollapsed && (
              <div className="border-t border-border px-2.5 py-2.5 space-y-2.5 pd-fade-in">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="px-1.5 py-0.5 rounded bg-background border border-border text-muted-foreground">{order.type}</span>
                  {marginPct !== 0 && (
                    <span className={`ml-auto font-mono font-semibold px-1.5 py-0.5 rounded ${marginPct >= 0 ? "bg-emerald-500/10 text-emerald-300" : "bg-rose-500/15 text-rose-300"}`}>
                      {marginPct >= 0 ? "+" : ""}
                      {marginPct.toFixed(0)}% margin
                    </span>
                  )}
                </div>

                {order.notes && <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 border-l-2 border-line pl-2">{order.notes}</p>}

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
                      <Button size="sm" onClick={handleStartPrint} className="flex-1 h-8 text-xs">
                        <Play className="fill-current" />
                        Start print
                      </Button>
                      <Button asChild size="sm" variant="outline" className="h-8 text-xs" title="Add the model files: Batsy slices, prices and queues it">
                        <Link href={`/slicer/link?id=${order.id}`}>
                          <Cpu />
                          Slice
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
  );
}
