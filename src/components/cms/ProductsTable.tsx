import { useState } from "react";
import { formatINR } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { Edit2, Trash2, CheckCircle2, XCircle, Search, Plus } from "lucide-react";
import { ProductDialog } from "./ProductDialog";

interface ProductsTableProps {
  products: Product[];
  onSave: (id: string | null, data: Partial<Product>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  uploadImage?: (file: File) => Promise<string>;
}

export function ProductsTable({ products, onSave, onDelete, uploadImage }: ProductsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();

  const filteredProducts = products.filter((p) =>
    p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingProduct(undefined);
    setDialogOpen(true);
  };

  const handleSave = async (data: Partial<Product>) => {
    await onSave(editingProduct?.id || null, data);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      await onDelete(id);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            className="pd-input pl-9"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button
          onClick={handleCreate}
          className="pd-btn pd-btn-primary px-4 py-2 flex items-center gap-2"
        >
          <Plus className="size-4" />
          New Product
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/30 border-b border-border">
              <tr>
                <th className="px-6 py-4 font-semibold">Image</th>
                <th className="px-6 py-4 font-semibold">Title</th>
                <th className="px-6 py-4 font-semibold">Category</th>
                <th className="px-6 py-4 font-semibold text-right">Base Price</th>
                <th className="px-6 py-4 font-semibold text-center">Featured</th>
                <th className="px-6 py-4 font-semibold text-center">Available</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-muted/10 transition-colors">
                    <td className="px-6 py-4">
                      {product.image_url ? (
                        <div className="size-10 rounded-md overflow-hidden bg-muted">
                          <img
                            src={product.image_url}
                            alt={product.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="size-10 rounded-md bg-muted/50 border border-border flex items-center justify-center text-xs text-muted-foreground">
                          No img
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 font-medium text-foreground">
                      {product.title}
                      {product.dimensions && (
                        <div className="text-[11px] text-muted-foreground font-normal mt-0.5">
                          {product.dimensions}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{product.category}</td>
                    <td className="px-6 py-4 text-right font-mono font-medium text-foreground">
                      {formatINR(product.base_price)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {product.featured ? (
                        <CheckCircle2 className="size-4 text-emerald-500 mx-auto" />
                      ) : (
                        <XCircle className="size-4 text-muted-foreground/50 mx-auto" />
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {product.is_available ? (
                        <CheckCircle2 className="size-4 text-emerald-500 mx-auto" />
                      ) : (
                        <XCircle className="size-4 text-rose-500 mx-auto" />
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleEdit(product)}
                          className="p-1.5 text-muted-foreground hover:text-primary transition-colors bg-muted/30 hover:bg-muted/50 rounded-md"
                          title="Edit"
                        >
                          <Edit2 className="size-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="p-1.5 text-muted-foreground hover:text-rose-500 transition-colors bg-muted/30 hover:bg-muted/50 rounded-md"
                          title="Delete"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editingProduct}
        onSave={handleSave}
        uploadImage={uploadImage}
      />
    </div>
  );
}
