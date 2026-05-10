import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Order, OrderStatus } from "@/lib/types";
import { toast } from "sonner";

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const isFirst = useRef(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setOrders(data as unknown as Order[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
<<<<<<< HEAD
    const channel = supabase.channel(`orders-realtime-${Date.now()}`);

    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "orders" },
      (payload) => {
        if (payload.eventType === "INSERT") {
          const row = payload.new as unknown as Order;
          setOrders((prev) =>
            prev.some((o) => o.id === row.id) ? prev : [row, ...prev]
          );
=======
    const channel = supabase
      .channel(`orders-realtime-${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const row = payload.new as unknown as Order;
          setOrders((prev) => (prev.some((o) => o.id === row.id) ? prev : [row, ...prev]));
>>>>>>> d60a6c983517d382e27ca2a4fd52a186fbc9eab3
          if (!isFirst.current) {
            flash(row.id);
            toast.success(`New order from ${row.customer_name}`);
          }
        } else if (payload.eventType === "UPDATE") {
          const row = payload.new as unknown as Order;
<<<<<<< HEAD
          setOrders((prev) =>
            prev.map((o) => (o.id === row.id ? row : o))
          );
=======
          setOrders((prev) => prev.map((o) => (o.id === row.id ? row : o)));
>>>>>>> d60a6c983517d382e27ca2a4fd52a186fbc9eab3
          flash(row.id);
        } else if (payload.eventType === "DELETE") {
          const oldRow = payload.old as { id: string };
          setOrders((prev) => prev.filter((o) => o.id !== oldRow.id));
        }
<<<<<<< HEAD
      }
    );

    channel.subscribe();
=======
      })
      .subscribe();
>>>>>>> d60a6c983517d382e27ca2a4fd52a186fbc9eab3
    isFirst.current = false;
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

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

  const create = useCallback(async (input: Omit<Order, "id" | "created_at" | "updated_at">) => {
    const { data, error } = await supabase.from("orders").insert(input).select().single();
    if (error) {
      toast.error(error.message);
      throw error;
    }
    toast.success("Order created");
    return data as unknown as Order;
  }, []);

  const updateStatus = useCallback(async (id: string, status: OrderStatus) => {
    // optimistic
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
  }, []);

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
    [orders],
  );

  return { orders, loading, create, updateStatus, remove, flashIds };
}
