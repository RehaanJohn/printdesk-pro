import { useEffect, useState } from "react";
import { formatINR } from "@/lib/pricing";
import type { Product } from "@/lib/types";
import { Edit2, Trash2, CheckCircle2, XCircle, Search, Plus, LayoutGrid, Rows3, ImageOff, Star } from "lucide-react";
import { ProductDialog } from "./ProductDialog";
import { useAuth } from "@/components/auth/AuthProvider";
import { rememberRecord } from "@/components/layout/recentRecords";

interface ProductsTableProps {
  products: Product[];
  requestedProduct?: string | null;
  onSave: (id: string | null, data: Partial<Product>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  uploadImage?: (file: File) => Promise<string>;
}

const CATS = ["Gaming & Anime", "Pop Culture & Sports", "Desk & Functional", "Sculptures & Decor", "Custom Gifts & Wearables"];

export function ProductsTable({ products, requestedProduct, onSave, onDelete, uploadImage }: ProductsTableProps) {
  const { me } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [cat, setCat] = useState("");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const requested = products.find((product) => product.id === requestedProduct);
  const product = dialogOpen ? editingProduct : requested;
  const login = me?.login;

  useEffect(() => {
    if (product && login) {
      rememberRecord(login, { href: `/cms?product=${encodeURIComponent(product.id)}`, label: product.title, detail: product.category });
    }
  }, [login, product]);

  const needle = searchTerm.toLowerCase();
  const filteredProducts = products.filter(
    (p) => (!cat || p.category === cat) && (p.title.toLowerCase().includes(needle) || p.category.toLowerCase().includes(needle)),
  );
  const live = products.filter((p) => p.is_available).length;

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setDialogOpen(true);
  };
  const handleCreate = () => {
    setEditingProduct(undefined);
    setDialogOpen(true);
  };
  const handleSave = async (data: Partial<Product>) => {
    await onSave(product?.id || null, data);
  };
  const handleDelete = async (p: Product) => {
    if (confirm(`Delete “${p.title}” from the website?`)) await onDelete(p.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {["", ...CATS].map((c) => {
            const n = c ? products.filter((p) => p.category === c).length : products.length;
            return (
              <button key={c || "all"} aria-pressed={cat === c} onClick={() => setCat(c)}
                className={`h-8 px-3 rounded-xs font-display uppercase tracking-[0.1em] text-[10px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${cat === c ? "border-primary bg-primary/12 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-line"}`}>
                {c || "All"} <span className="font-mono opacity-65 ml-1">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2 lg:ml-auto">
          <label className="relative flex-1 lg:w-60 lg:flex-none">
            <span className="sr-only">Search products</span>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <input className="pd-input pl-9" placeholder="Search products" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </label>
          <div className="flex p-0.5 rounded-sm border border-line bg-raised" role="group" aria-label="View">
            <button onClick={() => setView("grid")} aria-pressed={view === "grid"} title="Grid" aria-label="Grid view" className={`size-8 grid place-items-center rounded-xs cursor-pointer ${view === "grid" ? "bg-accent text-primary border border-line" : "text-muted-foreground hover:text-foreground"}`}><LayoutGrid className="size-4" /></button>
            <button onClick={() => setView("table")} aria-pressed={view === "table"} title="Table" aria-label="Table view" className={`size-8 grid place-items-center rounded-xs cursor-pointer ${view === "table" ? "bg-accent text-primary border border-line" : "text-muted-foreground hover:text-foreground"}`}><Rows3 className="size-4" /></button>
          </div>
          <button onClick={handleCreate} className="pd-btn pd-btn-primary" aria-label="New product">
            <Plus /> <span className="hidden sm:inline">New product</span>
          </button>
        </div>
      </div>

      <div className="text-xs text-muted-foreground font-mono">{live} live · {products.length - live} hidden · {products.filter((p) => p.featured).length} featured</div>

      {filteredProducts.length === 0 ? (
        <div className="pd-card py-14 text-center">
          <ImageOff className="size-6 mx-auto text-brass/70" />
          <div className="mt-3 font-display text-xs font-semibold uppercase tracking-[0.12em]">No products here</div>
          <div className="text-xs text-muted-foreground mt-1.5">{searchTerm || cat ? "Clear the filter or try another word." : "Add the first one with New product."}</div>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3">
          {filteredProducts.map((p) => (
            <article key={p.id} className={`group pd-card overflow-hidden transition-[border-color,transform] duration-150 hover:border-brass ${p.is_available ? "" : "opacity-60"}`}>
              <button onClick={() => handleEdit(p)} className="block w-full text-left cursor-pointer" aria-label={`Edit ${p.title}`}>
                <div className="aspect-square bg-background overflow-hidden relative border-b border-border">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" loading="lazy" />
                  ) : (
                    <div className="w-full h-full grid place-items-center"><ImageOff className="size-6 text-brass/60" /></div>
                  )}
                  <div className="absolute top-2 left-2 flex gap-1">
                    {p.featured && <span className="inline-flex items-center gap-1 font-display uppercase tracking-[0.1em] text-[10px] font-semibold px-2 py-0.5 rounded-xs bg-primary text-primary-foreground"><Star className="size-2.5 fill-current" />Featured</span>}
                    {!p.is_available && <span className="font-display uppercase tracking-[0.1em] text-[10px] font-semibold px-2 py-0.5 rounded-xs bg-background/90 text-muted-foreground border border-line">Hidden</span>}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">{p.title}</div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-[11px] text-muted-foreground truncate">{p.category}</span>
                    <span className="text-sm font-mono font-semibold tabular-nums text-primary">{formatINR(p.base_price)}</span>
                  </div>
                </div>
              </button>
              <div className="flex border-t border-border">
                <button onClick={() => handleEdit(p)} className="flex-1 h-9 font-display uppercase tracking-[0.1em] text-[10px] font-semibold text-muted-foreground hover:text-foreground hover:bg-raised flex items-center justify-center gap-1.5 cursor-pointer"><Edit2 className="size-3.5" />Edit</button>
                <button onClick={() => handleDelete(p)} className="w-10 h-9 border-l border-border text-muted-foreground hover:text-rose-300 hover:bg-rose-500/10 grid place-items-center cursor-pointer" aria-label={`Delete ${p.title}`}><Trash2 className="size-3.5" /></button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="pd-card df-paper overflow-hidden">
          <div className="pd-table-scroll" tabIndex={0} role="region" aria-label="Scrollable product catalog">
            <table className="pd-ledger w-full text-sm text-left">
              <caption className="sr-only">Website products</caption>
              <thead className="border-b border-border">
                <tr className="[&>th]:px-4 [&>th]:h-10 [&>th]:font-normal [&>th]:pd-eyebrow">
                  <th className="w-14"><span className="sr-only">Image</span></th>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="text-right">Price</th>
                  <th className="text-center">Featured</th>
                  <th className="text-center">Live</th>
                  <th className="text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-raised transition-colors">
                    <td className="px-4 py-2">
                      {p.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image_url} alt="" className="size-10 rounded object-cover bg-background" />
                      ) : (
                        <div className="size-10 rounded bg-background border border-border grid place-items-center"><ImageOff className="size-4 text-gray-600" /></div>
                      )}
                    </td>
                    <td className="px-4 py-2 font-medium">
                      {p.title}
                      {p.dimensions && <div className="text-[11px] text-muted-foreground font-normal font-mono">{p.dimensions}</div>}
                    </td>
                    <td className="px-4 py-2 text-muted-foreground text-xs">{p.category}</td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums text-primary">{formatINR(p.base_price)}</td>
                    <td className="px-4 py-2 text-center">{p.featured ? <CheckCircle2 className="size-4 text-primary mx-auto" aria-label="Featured" /> : <span className="text-muted-foreground/50">–</span>}</td>
                    <td className="px-4 py-2 text-center">{p.is_available ? <CheckCircle2 className="size-4 text-success mx-auto" aria-label="Live" /> : <XCircle className="size-4 text-muted-foreground/55 mx-auto" aria-label="Hidden" />}</td>
                    <td className="px-4 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => handleEdit(p)} className="size-8 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent" title="Edit" aria-label={`Edit ${p.title}`}><Edit2 className="size-4" /></button>
                        <button onClick={() => handleDelete(p)} className="size-8 grid place-items-center rounded-md text-muted-foreground hover:text-rose-300 hover:bg-rose-500/10" title="Delete" aria-label={`Delete ${p.title}`}><Trash2 className="size-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ProductDialog open={dialogOpen || !!requested} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open && requestedProduct) {
          const url = new URL(window.location.href);
          url.searchParams.delete("product");
          window.history.replaceState(null, "", url);
        }
      }} product={product} onSave={handleSave} uploadImage={uploadImage} />
    </div>
  );
}
