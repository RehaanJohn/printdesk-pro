import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import type { Product } from "@/lib/types";
import { compressImage } from "@/lib/imageCompression";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface ProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product;
  onSave: (data: Partial<Product>) => Promise<void>;
  uploadImage?: (file: File) => Promise<string>;
}

const CATEGORIES = [
  "Gaming & Anime",
  "Pop Culture & Sports",
  "Desk & Functional",
  "Sculptures & Decor",
  "Custom Gifts & Wearables"
] as const;

export function ProductDialog({ open, onOpenChange, product, onSave, uploadImage }: ProductDialogProps) {
  const [loading, setLoading] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: CATEGORIES[0] as Product["category"],
    base_price: "",
    dimensions: "",
    description: "",
    image_url: "",
    span_class: "col-span-1 row-span-1",
    featured: false,
    sort_order: "0",
    is_available: true,
  });

  useEffect(() => {
    if (product && open) {
      setForm({
        title: product.title,
        category: product.category as Product["category"],
        base_price: product.base_price.toString(),
        dimensions: product.dimensions || "",
        description: product.description || "",
        image_url: product.image_url || "",
        span_class: product.span_class,
        featured: product.featured,
        sort_order: product.sort_order.toString(),
        is_available: product.is_available,
      });
    } else if (open) {
      setForm({
        title: "",
        category: CATEGORIES[0],
        base_price: "",
        dimensions: "",
        description: "",
        image_url: "",
        span_class: "col-span-1 row-span-1",
        featured: false,
        sort_order: "0",
        is_available: true,
      });
    }
  }, [product, open]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.base_price) return;

    setLoading(true);
    try {
      await onSave({
        title: form.title,
        category: form.category,
        base_price: parseInt(form.base_price) || 0,
        dimensions: form.dimensions || null,
        description: form.description || null,
        image_url: form.image_url || null,
        span_class: form.span_class,
        featured: form.featured,
        sort_order: parseInt(form.sort_order) || 0,
        is_available: form.is_available,
      });
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">{product ? "Edit Product" : "New Product"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 col-span-2">
              <label className="text-sm font-medium text-foreground">Title *</label>
              <input
                className="pd-input"
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Iron Man Helmet"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Category</label>
              <select
                className="pd-input"
                value={form.category}
                onChange={(e) => set("category", e.target.value as Product["category"])}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Base Price (₹) *</label>
              <input
                type="number"
                className="pd-input"
                value={form.base_price}
                onChange={(e) => set("base_price", e.target.value)}
                placeholder="e.g. 1499"
                required
                min="0"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Dimensions</label>
              <input
                className="pd-input"
                value={form.dimensions}
                onChange={(e) => set("dimensions", e.target.value)}
                placeholder="e.g. 28cm × 22cm × 28cm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Sort Order</label>
              <input
                type="number"
                className="pd-input"
                value={form.sort_order}
                onChange={(e) => set("sort_order", e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="flex flex-col gap-1.5 col-span-2">
              <label className="text-sm font-medium text-foreground">Image</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImg || !uploadImage}
                    className="pd-input w-full file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-[11px] file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer disabled:opacity-50"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file || !uploadImage) return;
                      setUploadingImg(true);
                      try {
                        const compressed = await compressImage(file, 1200, 0.8);
                        const url = await uploadImage(compressed);
                        set("image_url", url);
                      } catch (error: any) {
                        console.error(error);
                        toast.error(error.message || "Failed to upload image");
                      } finally {
                        setUploadingImg(false);
                      }
                    }}
                  />
                  {uploadingImg && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <Loader2 className="size-4 animate-spin text-primary" />
                    </div>
                  )}
                </div>
                <input
                  className="pd-input flex-1"
                  value={form.image_url}
                  onChange={(e) => set("image_url", e.target.value)}
                  placeholder="Or paste URL here..."
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 col-span-2">
              <label className="text-sm font-medium text-foreground">Description</label>
              <textarea
                className="pd-input min-h-[80px]"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Product description..."
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Span Class (Bento grid)</label>
              <input
                className="pd-input"
                value={form.span_class}
                onChange={(e) => set("span_class", e.target.value)}
                placeholder="col-span-1 row-span-1"
              />
            </div>

            <div className="flex flex-col gap-3 justify-center">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer mt-6">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => set("featured", e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/20 accent-primary size-4"
                />
                Featured Product
              </label>

              <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(e) => set("is_available", e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/20 accent-primary size-4"
                />
                Available
              </label>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || uploadingImg || !form.title || !form.base_price}
              className="pd-btn pd-btn-primary px-6 py-2"
            >
              {loading ? "Saving..." : "Save Product"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
