import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Order, OrderStatus } from "@/lib/types";
import { toast } from "sonner";

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const isFirst = useRef(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load orders:", error);
        toast.error("Failed to load orders.");
        setOrders([]);
      } else if (data) {
        setOrders(data as unknown as Order[]);
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.error("Unexpected error loading orders:", err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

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
    // Clean up any existing channel first
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channelName = `orders-realtime-${Math.random().toString(36).substring(7)}`;
    const channel = supabase.channel(channelName);

    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as unknown as Order;
            setOrders((prev) =>
              prev.some((o) => o.id === row.id) ? prev : [row, ...prev]
            );
            if (!isFirst.current) {
              flash(row.id);
              toast.success(`New order from ${row.customer_name}`);
            }
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as unknown as Order;
            setOrders((prev) => prev.map((o) => (o.id === row.id ? row : o)));
            flash(row.id);
          } else if (payload.eventType === "DELETE") {
            const oldRow = payload.old as { id: string };
            setOrders((prev) => prev.filter((o) => o.id !== oldRow.id));
          }
        }
      )
      .subscribe((status, err) => {
        if (err) {
          console.error("Realtime subscription error:", err);
          toast.error("Realtime updates failed. Refresh to see new orders.");
        }
      });

    channelRef.current = channel;
    load();
    isFirst.current = false;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [load]);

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

  return { orders, loading, create, updateStatus, remove, markDelivered, getDeliveredOrders, logFailedPrint, flashIds };
}