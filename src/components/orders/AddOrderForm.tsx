import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { useOrders } from "@/hooks/useOrders";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import { CURRENT_USER } from "@/lib/types";

const TYPES = ["general", "miniature", "prototype", "functional", "decor"];

export function AddOrderForm() {
  const { create } = useOrders();
  const { rates } = usePricingRates();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customer_name: "",
    item_description: "",
    type: "general",
    due_date: "",
    notes: "",
    filament_grams: "",
    print_hours: "",
  });

  const grams = parseFloat(form.filament_grams) || 0;
  const hours = parseFloat(form.print_hours) || 0;
  const preview = calculatePrice(
    { filament_grams: grams, print_hours: hours },
    rates
  );

  const set = <K extends keyof typeof form>(k: K, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const errors = {
    customer_name: !form.customer_name.trim() ? "Required" : "",
    item_description: !form.item_description.trim() ? "Required" : "",
    filament_grams: grams < 0 ? "Must be ≥ 0" : "",
    print_hours: hours < 0 ? "Must be ≥ 0" : "",
  };
  const valid =
    form.customer_name.trim() &&
    form.item_description.trim() &&
    grams >= 0 &&
    hours >= 0;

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
        print_hours: hours,
        status: "pending",
        final_price: preview.final_price,
      });
      setForm({
        customer_name: "",
        item_description: "",
        type: "general",
        due_date: "",
        notes: "",
        filament_grams: "",
        print_hours: "",
      });
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pd-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-md bg-primary/10 text-primary grid place-items-center">
            <Plus className="size-4" />
          </div>
          <div className="text-left">
            <div className="text-sm font-semibold">New order</div>
            <div className="text-xs text-muted-foreground">
              Logged by{" "}
              <span className="font-mono">{CURRENT_USER.name}</span>
            </div>
          </div>
        </div>
        <ChevronDown
          className={`size-4 text-muted-foreground transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <form
          onSubmit={submit}
          className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border pt-5"
        >
          <Field label="Customer name" error={errors.customer_name}>
            <input
              className="pd-input"
              value={form.customer_name}
              onChange={(e) => set("customer_name", e.target.value)}
              placeholder="e.g. Ananya R."
            />
          </Field>

          <Field label="Type">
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

          <Field
            label="Item description"
            error={errors.item_description}
            full
          >
            <input
              className="pd-input"
              value={form.item_description}
              onChange={(e) => set("item_description", e.target.value)}
              placeholder="e.g. Custom phone stand"
            />
          </Field>

          <Field label="Filament (grams)" error={errors.filament_grams}>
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

          <Field label="Print hours" error={errors.print_hours}>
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

          <Field label="Due date">
            <input
              type="date"
              className="pd-input"
              value={form.due_date}
              onChange={(e) => set("due_date", e.target.value)}
            />
          </Field>

          <Field label="Estimated price">
            <div className="pd-input bg-muted/50 font-mono text-base flex items-center justify-between">
              <span>{formatINR(preview.final_price)}</span>
              <span className="text-[11px] text-muted-foreground">
                mfg {formatINR(preview.manufacturing_cost)}
              </span>
            </div>
          </Field>

          <Field label="Notes" full>
            <textarea
              className="pd-input min-h-20 resize-y"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Color, infill %, deadlines…"
            />
          </Field>

          <div className="md:col-span-2 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="pd-btn pd-btn-ghost"
            >
              Cancel
            </button>
            <button
              disabled={!valid || submitting}
              className="pd-btn pd-btn-primary disabled:opacity-60"
            >
              {submitting ? "Saving…" : "Create order"}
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
  full,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "md:col-span-2" : ""}>
      <label className="pd-label">{label}</label>
      {children}
      {error && (
        <div className="text-xs text-destructive mt-1">{error}</div>
      )}
    </div>
  );
}
