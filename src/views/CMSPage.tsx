"use client";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductsTable } from "@/components/cms/ProductsTable";
import { useProducts } from "@/hooks/useProducts";
import type { Product } from "@/lib/types";
import { Loader2 } from "lucide-react";

export function CMSPage() {
  const { products, loading, createProduct, updateProduct, removeProduct, uploadImage } = useProducts();

  const handleSave = async (id: string | null, data: Partial<Product>) => {
    if (id) {
      await updateProduct(id, data);
    } else {
      await createProduct(data as any);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Website CMS"
        subtitle="Manage products shown on the public DreamForge website."
      />

      {loading ? (
        <div className="flex items-center justify-center p-12 text-muted-foreground">
          <Loader2 className="size-8 animate-spin" />
        </div>
      ) : (
        <div className="animate-in fade-in duration-500">
          <ProductsTable
            products={products}
            onSave={handleSave}
            onDelete={removeProduct}
            uploadImage={uploadImage}
          />
        </div>
      )}
    </AppShell>
  );
}
