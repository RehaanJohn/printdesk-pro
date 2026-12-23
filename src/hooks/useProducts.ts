import { useEffect, useState, useCallback, useRef } from "react";
import { supabase, subscribeTable, publicFileUrl } from "@/integrations/supabase/client";
import type { Product } from "@/lib/types";
import { toast } from "sonner";

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const isFirst = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from("dreamforge_products")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load products:", error);
        setLoadError(error.message || "The workstation could not be reached.");
      } else {
        setProducts((data ?? []) as unknown as Product[]);
      }
    } catch (err) {
      console.error("Unexpected error loading products:", err);
      setLoadError(err instanceof Error ? err.message : "The workstation could not be reached.");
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
    const stop = subscribeTable("dreamforge_products", (payload) => {
      if (payload.eventType === "INSERT") {
        const row = payload.new as unknown as Product;
        setProducts((prev) =>
          prev.some((p) => p.id === row.id) ? prev : [...prev, row]
        );
        if (!isFirst.current) {
          flash(row.id);
        }
      } else if (payload.eventType === "UPDATE") {
        const row = payload.new as unknown as Product;
        setProducts((prev) => prev.map((p) => (p.id === row.id ? row : p)));
        flash(row.id);
      } else if (payload.eventType === "DELETE") {
        const oldRow = payload.old as { id: string };
        setProducts((prev) => prev.filter((p) => p.id !== oldRow.id));
      }
    });
    load();
    isFirst.current = false;

    return stop;
  }, [load]);

  const createProduct = useCallback(
    async (input: Omit<Product, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("dreamforge_products")
        .insert(input as any)
        .select()
        .single();
      if (error) {
        toast.error(error.message);
        throw error;
      }
      toast.success("Product created successfully");
      return data as unknown as Product;
    },
    []
  );

  const updateProduct = useCallback(
    async (id: string, updates: Partial<Omit<Product, "id" | "created_at" | "updated_at">>) => {
      const { error } = await supabase
        .from("dreamforge_products")
        .update(updates as any)
        .eq("id", id);
      if (error) {
        toast.error(error.message);
        throw error;
      }
      toast.success("Product updated successfully");
    },
    []
  );

  const removeProduct = useCallback(
    async (id: string) => {
      const prev = products;
      setProducts((p) => p.filter((p) => p.id !== id));
      const { error } = await supabase.from("dreamforge_products").delete().eq("id", id);
      if (error) {
        setProducts(prev);
        toast.error(error.message);
      } else {
        toast.success("Product deleted");
      }
    },
    [products]
  );

  const uploadImage = useCallback(async (file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop() || "webp";
    const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("Website_Showcase_pics")
      .upload(filePath, file);

    if (uploadError) {
      console.error("Error uploading image:", uploadError);
      throw uploadError;
    }

    return publicFileUrl("Website_Showcase_pics", filePath);
  }, []);

  return { products, loading, loadError, reload: load, createProduct, updateProduct, removeProduct, uploadImage, flashIds };
}
