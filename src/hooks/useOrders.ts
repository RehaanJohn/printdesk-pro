import { useEffect, useState, useCallback, useRef } from "react";
import { supabase, subscribeTable } from "@/integrations/supabase/client";
import type { Order, OrderStatus } from "@/lib/types";
import { toast } from "sonner";
import { isSoftwareEnquiry } from "@/lib/websiteOrders.mjs";

export function useOrders(scope: "all" | "enquiry" = "all") {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const isFirst = useRef(true);

  const load = useCallback(async () => {
    setLoadError(false);
    setLoading(true);
    try {
      let query = supabase.from("orders").select("*");
      if (scope === "enquiry") query = query.eq("order_mode", "enquiry");
      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) {
        setLoadError(true);
        console.error("Failed to load orders:", error);
        toast.error("Failed to load orders.");
        setOrders([]);
      } else if (data) {
        setOrders(data as unknown as Order[]);
      } else {
        setOrders([]);
      }
    } catch (err) {
      setLoadError(true);
      console.error("Unexpected error loading orders:", err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [scope]);

  const flash = (id: string) => {
    setFlashIds((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setFlashIds((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
    }, 1500);
  };

  useEffect(() => {
    const stop = subscribeTable("orders", (payload) => {
      if (payload.eventType === "INSERT") {
        const row = payload.new as unknown as Order;
        if (scope === "enquiry" && !isSoftwareEnquiry(row)) return;
        setOrders((prev) =>
          prev.some((o) => o.id === row.id) ? prev : [row, ...prev]
        );
        if (!isFirst.current) {
          flash(row.id);
          toast.success(`New ${isSoftwareEnquiry(row) ? "software enquiry" : "order"} from ${row.customer_name}`);
        }
      } else if (payload.eventType === "UPDATE") {
        const row = payload.new as unknown as Order;
        setOrders((prev) => {
          if (scope === "enquiry" && !isSoftwareEnquiry(row)) return prev.filter((o) => o.id !== row.id);
          return prev.some((o) => o.id === row.id) ? prev.map((o) => o.id === row.id ? row : o) : [row, ...prev];
        });
        flash(row.id);
      } else if (payload.eventType === "DELETE") {
        const oldRow = payload.old as { id: string };
        setOrders((prev) => prev.filter((o) => o.id !== oldRow.id));
      }
    });
    load();
    isFirst.current = false;

    return stop;
  }, [load, scope]);

  const create = useCallback(
    async (input: Omit<Order, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("orders")
        .insert(input)
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        throw error;
      }
      toast.success("Order created");
      return data as unknown as Order;
    },
    []
  );

  const updateStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", id);
      if (error) toast.error(error.message);
    },
    []
  );

  /** The Pending column's order: ids first to last (Suggested order, or a drag). Saved as queue_position 1, 2, 3… */
  const applyQueueOrder = useCallback(
    async (ids: string[]) => {
      const place = new Map(ids.map((id, i) => [id, i + 1]));
      const before = new Map(orders.map((o) => [o.id, o.queue_position ?? null]));
      setOrders((prev) => prev.map((o) => (place.has(o.id) ? { ...o, queue_position: place.get(o.id)! } : o)));
      const changed = ids.filter((id) => before.get(id) !== place.get(id));
      const results = await Promise.all(changed.map((id) => supabase.from("orders").update({ queue_position: place.get(id)! }).eq("id", id)));
      const failed = results.find((r) => r.error);
      if (failed?.error) {
        setOrders((prev) => prev.map((o) => (before.has(o.id) ? { ...o, queue_position: before.get(o.id) } : o)));
        toast.error(/queue_position/.test(failed.error.message) ? "Run the queue_order migration in Supabase first." : failed.error.message);
        return false;
      }
      return true;
    },
    [orders]
  );

  /** The price quoted to the customer, typed by hand (website requests, or a change after talking to them). */
  const updatePrice = useCallback(
    async (id: string, price: number) => {
      if (!Number.isFinite(price) || price < 0) return false;
      const before = orders.find((o) => o.id === id)?.quoted_price;
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, quoted_price: price } : o)));
      const { error } = await supabase.from("orders").update({ quoted_price: price }).eq("id", id);
      if (error) {
        setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, quoted_price: before ?? o.quoted_price } : o)));
        toast.error(error.message);
        return false;
      }
      toast.success(`Price set to ₹${price.toLocaleString("en-IN")}`);
      return true;
    },
    [orders]
  );

  const remove = useCallback(
    async (id: string) => {
      const prev = orders;
      setOrders((p) => p.filter((o) => o.id !== id));
      const { error } = await supabase.from("orders").delete().eq("id", id);
      if (error) {
        setOrders(prev);
        toast.error(error.message);
      } else {
        toast.success("Order deleted");
      }
    },
    [orders]
  );

  const markDelivered = useCallback(
    async (id: string) => {
      setOrders((prev) => prev.filter((o) => o.id !== id));
      const { error } = await supabase
        .from("orders")
        .update({ status: "delivered" })
        .eq("id", id);
      if (error) {
        toast.error("Failed to mark as delivered.");
        throw error;
      }
      toast.success("Order delivered!");
    },
    []
  );

  const getDeliveredOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("status", "delivered")
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return data as unknown as Order[];
  }, []);

  const logFailedPrint = useCallback(async (orderId: string, filamentWasted: number, hoursWasted: number, costOfFailure: number) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const newFailure = {
      date: new Date().toISOString(),
      filament_wasted: filamentWasted,
      hours_wasted: hoursWasted,
      cost: costOfFailure
    };

    const newFailedPrints = [...(order.failed_prints || []), newFailure];
    const newProductionCost = order.production_cost + costOfFailure;

    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, failed_prints: newFailedPrints, production_cost: newProductionCost } : o)));

    const { error } = await supabase
      .from("orders")
      .update({ failed_prints: newFailedPrints, production_cost: newProductionCost })
      .eq("id", orderId);
      
    if (error) {
      toast.error(error.message);
      // Revert optimistic update
      setOrders([...orders]);
    } else {
      toast.success(`Logged ${filamentWasted}g wasted. Profit margin updated.`);
    }
  }, [orders]);

  return { orders, loading, loadError, reload: load, create, updateStatus, updatePrice, applyQueueOrder, remove, markDelivered, getDeliveredOrders, logFailedPrint, flashIds };
}
