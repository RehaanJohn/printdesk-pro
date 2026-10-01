import { useState } from "react";
import { ChevronDown, Plus, TrendingUp, TrendingDown, Target, Building2 } from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import { useAuth } from "@/components/auth/AuthProvider";

const TYPES = ["General", "Keychains", "Figurines", "Custom"];

export function AddOrderForm() {
  const { create } = useOrders();
  const { rates } = usePricingRates();
  const { session } = useAuth();
  const userName = session?.user?.email?.split('@')[0].toUpperCase() || "OPERATOR";

  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customer_name: "",
    item_description: "",
    type: "General",
    due_date: "",
    notes: "",
    filament_grams: "",
    print_hours: "",
    quoted_price: "",
    override_production_cost: "",
    is_outsourced: false,
    outsourced_vendor: "",
  });

  const grams = parseFloat(form.filament_grams) || 0;
  const hours = parseFloat(form.print_hours) || 0;

  // Auto-calculated manufacturing cost from system rates
  const systemPricing = calculatePrice({ filament_grams: grams, print_hours: hours }, rates);
  const autoProductionCost = systemPricing.production_cost;
  const suggestedQuotedPrice = systemPricing.final_price;

  // Effective metrics
  const productionCost =
    form.override_production_cost !== ""
      ? parseFloat(form.override_production_cost) || 0
      : autoProductionCost;

  const quotedPrice = parseFloat(form.quoted_price) || 0;
  const profit = quotedPrice - productionCost;
  const marginPct = quotedPrice > 0 ? (profit / quotedPrice) * 100 : 0;

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const errors = {
    customer_name: !form.customer_name.trim() ? "Required" : "",
    item_description: !form.item_description.trim() ? "Required" : "",
    filament_grams: grams < 0 ? "Must be ≥ 0" : "",
    print_hours: hours < 0 ? "Must be ≥ 0" : "",
    quoted_price: quotedPrice <= 0 ? "Enter price" : "",
    outsourced_vendor:
      form.is_outsourced && !form.outsourced_vendor.trim() ? "Vendor name required" : "",
  };

  const valid =
    form.customer_name.trim() &&
    form.item_description.trim() &&
    grams >= 0 &&
    hours >= 0 &&
    quotedPrice > 0 &&
    (!form.is_outsourced || form.outsourced_vendor.trim());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSubmitting(true);
    try {
      await create({
        customer_name: form.customer_name.trim(),
        item_description: form.item_description.trim(),
        type: form.type,
        due_date: form.due_date || null,
        notes: form.notes || null,
        filament_grams: grams,
        failed_prints: [],
        print_hours: hours,
        // Outsourced prints skip pending and jump straight to 'printing' status
        status: form.is_outsourced ? "printing" : "pending",
        production_cost: productionCost,
        quoted_price: quotedPrice,
        is_outsourced: form.is_outsourced,
        outsourced_vendor: form.is_outsourced ? form.outsourced_vendor.trim() : null,
      });
      setForm({
        customer_name: "",
        item_description: "",
        type: "General",
        due_date: "",
        notes: "",
        filament_grams: "",
        print_hours: "",
        quoted_price: "",
        override_production_cost: "",
        is_outsourced: false,
        outsourced_vendor: "",
      });
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const isProfitable = profit >= 0;

  return (
    <div className="bg-card border border-border rounded-xl shadow-xs overflow-hidden transition-all duration-300">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-primary/10 text-primary grid place-items-center">
            <Plus className="size-4" />
          </div>
          <div className="text-left">
            <div className="text-[15px] font-semibold text-foreground">Create New Order</div>
            <div className="text-xs text-muted-foreground">
              Logged by <span className="font-mono">{userName}</span>
            </div>
          </div>
        </div>
        <ChevronDown
          className={`size-5 text-muted-foreground transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <form
          onSubmit={submit}
          className="px-6 pb-6 pt-2 border-t border-border animate-in fade-in slide-in-from-top-4 duration-300"
        >
          {/* Top Info Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            <Field label="Customer Name" error={errors.customer_name}>
              <input
                className="pd-input"
                value={form.customer_name}
                onChange={(e) => set("customer_name", e.target.value)}
                placeholder="e.g. John Doe"
              />
            </Field>

            <Field label="Project Type">
              <select
                className="pd-input"
                value={form.type}
                onChange={(e) => set("type", e.target.value)}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Item Description" error={errors.item_description} full>
              <input
                className="pd-input"
                value={form.item_description}
                onChange={(e) => set("item_description", e.target.value)}
                placeholder="e.g. Custom articulating dragon"
              />
            </Field>

            <Field label="Filament Used (grams)" error={errors.filament_grams}>
              <input
                className="pd-input font-mono"
                type="number"
                min="0"
                step="0.1"
                value={form.filament_grams}
                onChange={(e) => set("filament_grams", e.target.value)}
                placeholder="0"
              />
            </Field>

            <Field label="Print Time (hours)" error={errors.print_hours}>
              <input
                className="pd-input font-mono"
                type="number"
                min="0"
                step="0.1"
                value={form.print_hours}
                onChange={(e) => set("print_hours", e.target.value)}
                placeholder="0"
              />
            </Field>
          </div>

          <div className="my-6 border-t border-border/50"></div>

          {/* Outsourcing Checkbox Section */}
          <div className="bg-muted/20 border border-border/70 rounded-xl p-4 mb-6 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_outsourced}
                onChange={(e) => set("is_outsourced", e.target.checked)}
                className="size-4 rounded border-border text-primary focus:ring-primary/20 accent-primary"
              />
              <div className="flex items-center gap-2">
                <Building2 className="size-4 text-blue-500" />
                <span className="text-sm font-semibold text-foreground">Outsourced Print</span>
              </div>
            </label>
            <p className="text-xs text-muted-foreground pl-7">
              Checking this bypasses the Pending queue and moves the order directly into the{" "}
              <strong className="text-foreground font-medium">Currently Printing</strong> status
              with your vendor details.
            </p>

            {form.is_outsourced && (
              <div className="pl-7 pt-2 animate-in fade-in duration-200">
                <Field label="Outsource Service / Vendor Name" error={errors.outsourced_vendor}>
                  <input
                    className="pd-input bg-background"
                    value={form.outsourced_vendor}
                    onChange={(e) => set("outsourced_vendor", e.target.value)}
                    placeholder="e.g. PCBWay, Shapeways, Local Studio B"
                  />
                </Field>
              </div>
            )}
          </div>

          {/* Pricing & Profit Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Field label="Production Cost" hint={`Auto: ${formatINR(autoProductionCost)}`}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    ₹
                  </span>
                  <input
                    className="pd-input pl-7 font-mono"
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.override_production_cost}
                    onChange={(e) => set("override_production_cost", e.target.value)}
                    placeholder={autoProductionCost.toFixed(2)}
                  />
                </div>
              </Field>

              <Field
                label="Quoted Price"
                error={errors.quoted_price}
                hint={`Suggested: ${formatINR(suggestedQuotedPrice)}`}
              >
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    ₹
                  </span>
                  <input
                    className="pd-input pl-7 font-mono font-medium text-foreground"
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.quoted_price}
                    onChange={(e) => set("quoted_price", e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </Field>
            </div>

            {/* Profit Margin Summary */}
            <div className="bg-muted/30 border border-border rounded-xl p-4 flex flex-col justify-center">
              <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Target className="size-3.5" /> Profit Margin
              </div>
              <div className="flex items-end justify-between">
                <div className="flex flex-col">
                  <span
                    className={`text-2xl font-mono font-bold tracking-tight ${isProfitable ? "text-emerald-500" : "text-rose-500"}`}
                  >
                    {formatINR(profit)}
                  </span>
                </div>
                <div
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold font-mono ${isProfitable ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/10 text-rose-600 dark:text-rose-400"}`}
                >
                  {isProfitable ? (
                    <TrendingUp className="size-3" />
                  ) : (
                    <TrendingDown className="size-3" />
                  )}
                  {marginPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          <div className="my-6 border-t border-border/50"></div>

          {/* Bottom Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 mb-6">
            <Field label="Due Date">
              <input
                type="date"
                className="pd-input text-sm"
                value={form.due_date}
                onChange={(e) => set("due_date", e.target.value)}
              />
            </Field>

            <Field label="Additional Notes" full>
              <textarea
                className="pd-input min-h-[80px] resize-y text-sm"
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Specific color requests, infill %, deadlines..."
              />
            </Field>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              disabled={!valid || submitting}
              className="pd-btn pd-btn-primary px-6 py-2 shadow-xs disabled:opacity-50"
            >
              {submitting
                ? "Creating Order..."
                : form.is_outsourced
                  ? "Create Outsourced Order"
                  : "Create Order"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Field({
  label,
  children,
  error,
  hint,
  full,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  hint?: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "md:col-span-2" : "flex flex-col gap-1.5"}>
      <div className="flex justify-between items-end">
        <label className="text-sm font-medium text-foreground">{label}</label>
        {hint && <span className="text-[11px] font-mono text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error && <div className="text-[11px] font-medium text-destructive mt-0.5">{error}</div>}
    </div>
  );
}
