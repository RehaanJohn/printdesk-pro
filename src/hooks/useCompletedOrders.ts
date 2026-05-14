import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface CompletedOrder {
  id: string;
  original_order_id: string;
  customer_name: string;
  item_description: string;
  type: string;
  filament_grams: number;
  print_hours: number;
  final_price: number;
  delivered_at: string;
  created_at: string;
}

export function useCompletedOrders() {
  const [orders, setOrders] = useState<CompletedOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("completed_orders")
        .select("*")
        .order("delivered_at", { ascending: false });

      if (error) {
        console.error("Failed to load completed orders:", error);
        toast.error("Failed to load completed orders.");
      } else {
        setOrders(data || []);
      }
    } catch (err) {
      console.error("Unexpected error loading completed orders:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addCompletedOrder = useCallback(
    async (order: {
      original_order_id: string;
      customer_name: string;
      item_description: string;
      type: string;
      filament_grams: number;
      print_hours: number;
      final_price: number;
    }) => {
      const { data, error } = await supabase
        .from("completed_orders")
        .insert(order)
        .select()
        .single();

      if (error) {
        toast.error("Failed to save completed order.");
        throw error;
      }

      setOrders((prev) => [data, ...prev]);
      toast.success("Order delivered and added to revenue.");
      return data;
    },
    []
  );

  const totalRevenue = orders.reduce((sum, o) => sum + o.final_price, 0);
  const orderCount = orders.length;

  return { orders, loading, addCompletedOrder, totalRevenue, orderCount, reload: load };
}