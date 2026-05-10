import { useEffect, useState } from "react";
import { Save, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR, DEFAULT_RATES } from "@/lib/pricing";
import { toast } from "sonner";

const FIELDS: {
  key: keyof typeof DEFAULT_RATES;
  label: string;
  suffix: string;
}[] = [
  { key: "filament_cost_per_gram", label: "Filament cost", suffix: "₹/g" },
  { key: "machine_rate_per_hour", label: "Machine rate", suffix: "₹/hr" },
  { key: "electricity_rate_per_hour", label: "Electricity", suffix: "₹/hr" },
  { key: "maintenance_pct", label: "Maintenance buffer", suffix: "%" },
  { key: "risk_pct", label: "Risk buffer", suffix: "%" },
  { key: "labour_pct", label: "Labour buffer", suffix: "%" },
  { key: "design_pct", label: "Design buffer", suffix: "%" },
  { key: "packaging_flat", label: "Packaging (flat)", suffix: "₹" },
  { key: "profit_margin_pct", label: "Profit margin", suffix: "%" },
];

export function PricingPage() {
  const { rates, save, saving, loading } = usePricingRates();
  const [form, setForm] = useState(rates);
  const [grams, setGrams] = useState(150);
  const [hours, setHours] = useState(4);

  useEffect(() => setForm(rates), [rates]);

  const breakdown = calculatePrice(
    { filament_grams: grams, print_hours: hours },
    form
  );

  const onChange = (k: keyof typeof form, v: string) => {
    const num = parseFloat(v);
    setForm((f) => ({ ...f, [k]: isNaN(num) ? 0 : num }));
  };

  const onSave = async () => {
    try {
      await save(form);
      toast.success("Pricing rates saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Pricing Rates"
        subtitle="Tune the manufacturing formula. Changes recalculate instantly."
        actions={
          <>
            <button
              className="pd-btn pd-btn-ghost"
              onClick={() => setForm(rates)}
            >
              <RotateCcw className="size-4" /> Reset
            </button>
            <button
              className="pd-btn pd-btn-primary"
              onClick={onSave}
              disabled={saving || loading}
            >
              <Save className="size-4" /> {saving ? "Saving…" : "Save"}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 pd-card p-5">
          <div className="text-sm font-semibold mb-4">Rate parameters</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="pd-label">{f.label}</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    className="pd-input font-mono pr-12"
                    value={form[f.key] as number}
                    onChange={(e) => onChange(f.key, e.target.value)}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground">
                    {f.suffix}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pd-card p-5">
          <div className="text-sm font-semibold mb-4">Live calculator</div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="pd-label">Grams</label>
              <input
                type="number"
                className="pd-input font-mono"
                value={grams}
                onChange={(e) => setGrams(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="pd-label">Hours</label>
              <input
                type="number"
                className="pd-input font-mono"
                value={hours}
                onChange={(e) => setHours(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <Row label="Filament" value={breakdown.filament_cost} />
            <Row label="Machine" value={breakdown.machine_cost} />
            <Row label="Electricity" value={breakdown.electricity_cost} />
            <Divider />
            <Row label="Subtotal" value={breakdown.subtotal} bold />
            <Row label="Buffers" value={breakdown.buffer_amount} />
            <Row label="Packaging" value={breakdown.packaging} />
            <Divider />
            <Row
              label="Manufacturing"
              value={breakdown.manufacturing_cost}
              bold
            />
            <div className="mt-3 p-3 rounded-md bg-primary/10 border border-primary/30 flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-primary">
                Final price
              </span>
              <span className="font-mono text-2xl font-medium text-primary">
                {formatINR(breakdown.final_price)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: number;
  bold?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? "font-medium" : "text-muted-foreground"}>
        {label}
      </span>
      <span className={`font-mono ${bold ? "font-medium" : ""}`}>
        {formatINR(value)}
      </span>
    </div>
  );
}
function Divider() {
  return <div className="h-px bg-border my-1" />;
}
