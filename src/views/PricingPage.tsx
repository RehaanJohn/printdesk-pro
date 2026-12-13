"use client";

import { useEffect, useState } from "react";
import { Save, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR, DEFAULT_RATES } from "@/lib/pricing";
import { toast } from "sonner";

type RateKey = keyof typeof DEFAULT_RATES;
const GROUPS: { title: string; hint: string; fields: { key: RateKey; label: string; suffix: string }[] }[] = [
  {
    title: "Running costs",
    hint: "What a print really costs you",
    fields: [
      { key: "filament_cost_per_gram", label: "Filament", suffix: "₹/g" },
      { key: "machine_rate_per_hour", label: "Machine", suffix: "₹/h" },
      { key: "electricity_rate_per_hour", label: "Electricity", suffix: "₹/h" },
      { key: "packaging_flat", label: "Packaging", suffix: "₹ each" },
    ],
  },
  {
    title: "Buffers",
    hint: "Added on top of the running costs",
    fields: [
      { key: "maintenance_pct", label: "Maintenance", suffix: "%" },
      { key: "risk_pct", label: "Risk of failure", suffix: "%" },
      { key: "labour_pct", label: "Labour", suffix: "%" },
      { key: "design_pct", label: "Design", suffix: "%" },
    ],
  },
  {
    title: "Margin",
    hint: "Your profit on top of everything",
    fields: [{ key: "profit_margin_pct", label: "Profit margin", suffix: "%" }],
  },
];

const SAMPLES = [
  { label: "Keychain", g: 12, h: 0.7 },
  { label: "Figurine", g: 120, h: 6 },
  { label: "Large part", g: 420, h: 18 },
];

export function PricingPage() {
  const { rates, save, saving, loading } = usePricingRates();
  const [form, setForm] = useState(rates);
  const [grams, setGrams] = useState(150);
  const [hours, setHours] = useState(4);

  useEffect(() => setForm(rates), [rates]);

  const b = calculatePrice({ filament_grams: grams, print_hours: hours }, form);
  const before = calculatePrice({ filament_grams: grams, print_hours: hours }, rates);
  const changed = (Object.keys(DEFAULT_RATES) as RateKey[]).filter((k) => form[k] !== rates[k]);
  const dirty = changed.length > 0;

  const onChange = (k: RateKey, v: string) => {
    const num = parseFloat(v);
    setForm((f) => ({ ...f, [k]: isNaN(num) ? 0 : num }));
  };

  const onSave = async () => {
    try {
      await save(form);
      toast.success("Rates saved. New quotes use them now.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save the rates. Try again.");
    }
  };

  const parts = [
    { label: "Filament", v: b.filament_cost, c: "bg-amber-400" },
    { label: "Machine", v: b.machine_cost, c: "bg-sky-400" },
    { label: "Electricity", v: b.electricity_cost, c: "bg-sky-700" },
    { label: "Buffers", v: b.buffer_amount, c: "bg-gray-500" },
    { label: "Packaging", v: b.packaging, c: "bg-gray-700" },
    { label: "Profit", v: b.final_price - b.manufacturing_cost, c: "bg-emerald-400" },
  ];
  const total = Math.max(1, b.final_price);

  return (
    <AppShell>
      <PageHeader
        title="Pricing"
        subtitle="The formula behind every quote, on this site and in Batsy's slicer. Try it on the right before you save."
        actions={
          <>
            <button className="pd-btn pd-btn-ghost" onClick={() => setForm(rates)} disabled={!dirty}>
              <RotateCcw /> Undo changes
            </button>
            <button className="pd-btn pd-btn-primary" onClick={onSave} disabled={saving || loading || !dirty}>
              <Save /> {saving ? "Saving…" : dirty ? `Save ${changed.length} change${changed.length === 1 ? "" : "s"}` : "Saved"}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22rem] gap-4 items-start">
        <div className="space-y-4">
          {GROUPS.map((g) => (
            <section key={g.title} className="pd-card p-4 sm:p-5">
              <div className="flex items-baseline gap-2.5 mb-4">
                <h2 className="text-sm font-semibold">{g.title}</h2>
                <span className="text-xs text-muted-foreground">{g.hint}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {g.fields.map((f) => {
                  const was = rates[f.key] as number;
                  const isChanged = form[f.key] !== was;
                  return (
                    <div key={f.key}>
                      <label htmlFor={`rate-${f.key}`} className="pd-label">{f.label}</label>
                      <div className="relative">
                        <input
                          id={`rate-${f.key}`}
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          className={`pd-input font-mono pr-16 ${isChanged ? "!border-primary/60" : ""}`}
                          value={form[f.key] as number}
                          onChange={(e) => onChange(f.key, e.target.value)}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-muted-foreground pointer-events-none">{f.suffix}</span>
                      </div>
                      <div className="h-4 mt-1 text-[11px] font-mono text-amber-300">{isChanged ? `was ${was}` : ""}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <aside className="pd-card overflow-hidden lg:sticky lg:top-[4.75rem]" aria-label="Try the formula">
          <div className="px-4 h-12 flex items-center border-b border-border">
            <h2 className="pd-eyebrow text-foreground/80">Try it</h2>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-1.5">
              {SAMPLES.map((x) => (
                <button key={x.label} onClick={() => { setGrams(x.g); setHours(x.h); }}
                  className={`flex-1 h-8 rounded text-[11px] border transition-colors ${grams === x.g && hours === x.h ? "border-primary bg-primary/10 text-primary" : "border-line text-muted-foreground hover:text-foreground"}`}>
                  {x.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="try-g" className="pd-label">Filament (g)</label>
                <input id="try-g" type="number" inputMode="decimal" className="pd-input font-mono" value={grams} onChange={(e) => setGrams(parseFloat(e.target.value) || 0)} />
              </div>
              <div>
                <label htmlFor="try-h" className="pd-label">Hours</label>
                <input id="try-h" type="number" inputMode="decimal" className="pd-input font-mono" value={hours} onChange={(e) => setHours(parseFloat(e.target.value) || 0)} />
              </div>
            </div>

            <div>
              <div className="flex h-2 rounded-full overflow-hidden bg-gray-800" aria-hidden>
                {parts.map((x) => <span key={x.label} className={`${x.c} transition-all duration-300`} style={{ width: `${(100 * Math.max(0, x.v)) / total}%` }} />)}
              </div>
              <dl className="mt-3 space-y-1.5 text-xs">
                {parts.map((x) => (
                  <div key={x.label} className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-muted-foreground"><span className={`size-2 rounded-sm ${x.c}`} />{x.label}</dt>
                    <dd className="font-mono tabular-nums">{formatINR(x.v)}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-border pt-1.5">
                  <dt className="text-foreground font-medium">Cost to make</dt>
                  <dd className="font-mono tabular-nums font-semibold">{formatINR(b.manufacturing_cost)}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-md border border-primary/30 bg-primary/[0.07] p-3">
              <div className="flex items-end justify-between">
                <span className="pd-eyebrow text-amber-300">Customer pays</span>
                <span className="font-mono text-3xl font-semibold tabular-nums tracking-tight text-primary">{formatINR(b.final_price)}</span>
              </div>
              {dirty && before.final_price !== b.final_price && (
                <div className="text-[11px] font-mono text-muted-foreground mt-1 text-right">
                  was {formatINR(before.final_price)} ({b.final_price > before.final_price ? "+" : ""}{formatINR(b.final_price - before.final_price)})
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
