import { Order, type OrderStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { format } from "date-fns";
import { Check, Clock, Package, Truck, Trash2 } from "lucide-react";
import { useOrders } from "@/hooks/useOrders";

interface OrderCardProps {
  order: Order;
  flash?: boolean;
  onUpdateStatus: (id: string, status: OrderStatus) => Promise<void>;
  onComplete: (order: Order) => Promise<void>;
  showDeliverButton: boolean;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending", color: "bg-yellow-500" },
  printing: { label: "Printing", color: "bg-blue-500" },
  ready_for_delivery: { label: "Ready", color: "bg-purple-500" },
  delivered: { label: "Delivered", color: "bg-green-500" },
  cancelled: { label: "Cancelled", color: "bg-red-500" },
};

export function OrderCard({
  order,
  flash,
  onUpdateStatus,
  onComplete,
  showDeliverButton,
}: OrderCardProps) {
  const { remove } = useOrders();
  const status = statusConfig[order.status] || { label: order.status, color: "bg-gray-500" };

  const handleComplete = async () => {
    await onUpdateStatus(order.id, "ready_for_delivery");
  };

  const handleDeliver = async () => {
    await onComplete(order);
  };

  const handleDelete = async () => {
    if (confirm("Delete this order?")) {
      await remove(order.id);
    }
  };

  return (
    <Card
      className={`transition-all duration-300 ${
        flash ? "ring-2 ring-green-500 shadow-lg" : ""
      }`}
    >
      <CardHeader className="pb-2 space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-lg">{order.customer_name}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {order.item_description}
            </p>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-green-600">
              ${order.final_price.toFixed(2)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={`${status.color} text-white`}>{status.label}</Badge>
          <Badge variant="outline">{order.type}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Package className="h-4 w-4" />
            <span>{order.filament_grams}g</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{order.print_hours}h</span>
          </div>
          {order.due_date && (
            <div className="flex items-center gap-1 ml-auto">
              <span>Due: {format(new Date(order.due_date), "MMM d")}</span>
            </div>
          )}
        </div>

        {order.notes && (
          <p className="text-xs text-muted-foreground bg-muted p-2 rounded">
            {order.notes}
          </p>
        )}

        <div className="flex items-center gap-2 pt-2">
          {!showDeliverButton && order.status === "pending" && (
            <Button size="sm" onClick={handleComplete} className="flex-1">
              <Check className="h-4 w-4 mr-1" />
              Start Printing
            </Button>
          )}
          {!showDeliverButton && order.status === "printing" && (
            <Button size="sm" onClick={handleComplete} className="flex-1">
              <Check className="h-4 w-4 mr-1" />
              Complete Print
            </Button>
          )}
          {showDeliverButton && (
            <Button size="sm" onClick={handleDeliver} className="flex-1 bg-green-600 hover:bg-green-700">
              <Truck className="h-4 w-4 mr-1" />
              Mark Delivered
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}