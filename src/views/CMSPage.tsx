"use client";

import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProductsTable } from "@/components/cms/ProductsTable";
import { useProducts } from "@/hooks/useProducts";
import type { Product } from "@/lib/types";

export function CMSPage() {
  const requestedProduct = useSearchParams().get("product");
  const { products, loading, createProduct, updateProduct, removeProduct, uploadImage } = useProducts();

  const handleSave = async (id: string | null, data: Partial<Product>) => {
    if (id) {
      await updateProduct(id, data);
    } else {
      await createProduct(data as any);
    }
  };

  return (
    <>
      <PageHeader
        title="Website"
        subtitle="The products on the public DreamForge site. Hidden ones stay here but don't show to customers."
      />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="pd-card aspect-[4/5] animate-pulse" />)}
        </div>
      ) : (
        <div>
          <ProductsTable
            products={products}
            requestedProduct={requestedProduct}
            onSave={handleSave}
            onDelete={removeProduct}
            uploadImage={uploadImage}
          />
        </div>
      )}
    </>
  );
}
