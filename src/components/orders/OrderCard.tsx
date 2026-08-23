import { useState } from "react";
import { Order, type OrderStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { 
  CheckCircle2, 
  Clock, 
  Package, 
  Truck, 
  Trash2, 
  AlertTriangle, 
  Play, 
  ArrowRight, 
  GripVertical,
  Check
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

interface OrderCardProps {
  order: Order;
  index: number;
  flash?: boolean;
}

const statusConfig: Record<string, { label: string; badgeStyle: string }> = {
  pending: { label: "Pending", badgeStyle: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" },
  printing: { label: "Printing", badgeStyle: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20" },
  ready_for_delivery: { label: "Ready", badgeStyle: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20" },
  delivered: { label: "Delivered", badgeStyle: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" },
  cancelled: { label: "Cancelled", badgeStyle: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20" },
};

export function OrderCard({
  order,
  index,
  flash,
}: OrderCardProps) {
  const { remove, updateStatus, markDelivered, logFailedPrint } = useOrders();
  const { rates } = usePricingRates();
  
  const [failOpen, setFailOpen] = useState(false);
  const [wastedGrams, setWastedGrams] = useState("");
  const [wastedHours, setWastedHours] = useState("");
  const [loggingFailure, setLoggingFailure] = useState(false);

  const status = statusConfig[order.status] || { label: order.status, badgeStyle: "bg-muted text-muted-foreground" };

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

  // Profit calculation for badge display
  const profit = order.quoted_price - order.production_cost;
  const marginPct = order.quoted_price > 0 ? (profit / order.quoted_price) * 100 : 0;

  return (
    <Draggable draggableId={order.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className="mb-3 group"
        >
          <Card
            className={`transition-all duration-200 bg-card border border-border/80 ${
              snapshot.isDragging 
                ? "shadow-2xl ring-2 ring-primary scale-[1.02] rotate-1" 
                : "shadow-xs hover:shadow-md hover:border-border"
            } ${flash ? "ring-2 ring-emerald-500 shadow-emerald-500/20" : ""}`}
          >
            <CardContent className="p-4 space-y-3">
              {/* Header: Drag handle, Customer name, Price */}
              <div className="flex items-start gap-2">
                <div 
                  {...provided.dragHandleProps}
                  className="mt-0.5 text-muted-foreground/40 group-hover:text-muted-foreground/80 hover:bg-muted p-1 rounded transition-colors cursor-grab active:cursor-grabbing shrink-0"
                  title="Drag to move order"
                >
                  <GripVertical className="size-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm text-foreground truncate">{order.customer_name}</h3>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-mono font-bold text-foreground">
                        ₹{Number(order.quoted_price).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {order.item_description}
                  </p>
                </div>
              </div>

              {/* Badges & Metadata */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${status.badgeStyle}`}>
                  {status.label}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-muted/60 text-muted-foreground">
                  {order.type}
                </span>

                {marginPct !== 0 && (
                  <span className={`ml-auto text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                    marginPct >= 0 
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' 
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                  }`}>
                    {marginPct >= 0 ? '+' : ''}{marginPct.toFixed(0)}% margin
                  </span>
                )}
              </div>

              {/* Print Stats */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground bg-muted/30 px-3 py-2 rounded-lg border border-border/40">
                <div className="flex items-center gap-1.5 font-mono">
                  <Package className="h-3.5 w-3.5 text-muted-foreground/70" />
                  <span>{order.filament_grams}g</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground/70" />
                  <span>{order.print_hours}h</span>
                </div>
                {order.due_date && (
                  <div className="flex items-center gap-1 ml-auto text-[11px] font-medium text-foreground/80">
                    <span>Due {format(new Date(order.due_date), "MMM d")}</span>
                  </div>
                )}
              </div>

              {/* Notes if any */}
              {order.notes && (
                <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-md line-clamp-2 italic">
                  "{order.notes}"
                </p>
              )}

              {/* Logged Failures Summary */}
              {order.failed_prints && order.failed_prints.length > 0 && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-2 flex flex-col gap-1">
                  <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 uppercase tracking-wide">
                    <AlertTriangle className="size-3" /> Failed Prints ({order.failed_prints.length})
                  </div>
                  <div className="text-[11px] text-rose-700 dark:text-rose-300 font-mono">
                    Wasted: {order.failed_prints.reduce((acc, f) => acc + f.filament_wasted, 0)}g filament 
                    (<span className="font-semibold">+₹{order.failed_prints.reduce((acc, f) => acc + f.cost, 0).toFixed(0)}</span> cost)
                  </div>
                </div>
              )}

              {/* Action Buttons Bar */}
              <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                {order.status === "pending" && (
                  <Button 
                    size="sm" 
                    onClick={handleStartPrint} 
                    className="flex-1 text-xs h-8 bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
                  >
                    <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
                    Start Print
                  </Button>
                )}

                {order.status === "printing" && (
                  <>
                    <Button 
                      size="sm" 
                      onClick={handleFinishPrint} 
                      className="flex-1 text-xs h-8 bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                    >
                      <Check className="h-3.5 w-3.5 mr-1" />
                      Finish Print
                    </Button>

                    <Dialog open={failOpen} onOpenChange={setFailOpen}>
                      <DialogTrigger asChild>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="text-xs h-8 border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                        >
                          <AlertTriangle className="h-3.5 w-3.5 mr-1 text-rose-500" />
                          Failed Print
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[400px]">
                        <form onSubmit={handleLogFailure}>
                          <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-rose-600">
                              <AlertTriangle className="size-5" /> Log Failed Print
                            </DialogTitle>
                            <DialogDescription className="text-xs">
                              Log the wasted material and print hours. The system will automatically add the extra cost to your Production Cost and adjust profit margins.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                              <Label htmlFor="filament" className="text-right text-xs">
                                Wasted (g)
                              </Label>
                              <Input
                                id="filament"
                                type="number"
                                min="0"
                                step="0.1"
                                value={wastedGrams}
                                onChange={(e) => setWastedGrams(e.target.value)}
                                className="col-span-3 font-mono text-sm"
                                placeholder="e.g. 45"
                                required
                              />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                              <Label htmlFor="hours" className="text-right text-xs">
                                Wasted (h)
                              </Label>
                              <Input
                                id="hours"
                                type="number"
                                min="0"
                                step="0.1"
                                value={wastedHours}
                                onChange={(e) => setWastedHours(e.target.value)}
                                className="col-span-3 font-mono text-sm"
                                placeholder="e.g. 2.0"
                                required
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setFailOpen(false)}>
                              Cancel
                            </Button>
                            <Button type="submit" variant="destructive" disabled={loggingFailure}>
                              {loggingFailure ? "Logging..." : "Add to Waste Log"}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </>
                )}

                {order.status === "ready_for_delivery" && (
                  <Button 
                    size="sm" 
                    onClick={handleDeliver} 
                    className="flex-1 text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-xs"
                  >
                    <Truck className="h-3.5 w-3.5 mr-1.5" />
                    Complete Delivery
                  </Button>
                )}

                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={handleDelete} 
                  className="h-8 w-8 p-0 text-muted-foreground/60 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  title="Delete Order"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </Draggable>
  );
}