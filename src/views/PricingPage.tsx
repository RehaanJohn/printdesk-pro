"use client";

import { useEffect, useState } from "react";
import { Save, RotateCcw } from "lucide-react";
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
    { label: "Filament", v: b.filament_cost, c: "bg-holo" },
    { label: "Machine", v: b.machine_cost, c: "bg-brass" },
    { label: "Electricity", v: b.electricity_cost, c: "bg-[#c6ae8d]" },
    { label: "Buffers", v: b.buffer_amount, c: "bg-[#6e5a44]" },
    { label: "Packaging", v: b.packaging, c: "bg-[#43372a]" },
    { label: "Profit", v: b.final_price - b.manufacturing_cost, c: "bg-primary" },
  ];
  const total = Math.max(1, b.final_price);

  return (
    <>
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
                <h2 className="pd-panel-title">{g.title}</h2>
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
                      <div className="h-4 mt-1 text-[11px] font-mono text-primary">{isChanged ? `was ${was}` : ""}</div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <aside className="pd-card pd-reticle overflow-hidden lg:sticky lg:top-[4.75rem]" aria-label="Try the formula">
          <header className="pd-section-header border-t-2 border-t-primary"><h2 className="pd-section-title">Quote calculator</h2></header>
          <div className="p-4 space-y-4">
            <div className="flex gap-1.5">
              {SAMPLES.map((x) => (
                <button key={x.label} aria-pressed={grams === x.g && hours === x.h} onClick={() => { setGrams(x.g); setHours(x.h); }}
                  className={`flex-1 h-8 rounded-xs font-display uppercase tracking-[0.09em] text-[10px] font-semibold border transition-colors cursor-pointer ${grams === x.g && hours === x.h ? "border-primary bg-primary/12 text-primary" : "border-line bg-raised text-muted-foreground hover:text-foreground hover:border-brass"}`}>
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
              <div className="flex h-2.5 rounded-xs overflow-hidden bg-raised border border-border" aria-hidden>
                {parts.map((x) => <span key={x.label} className={`${x.c} transition-all duration-300`} style={{ width: `${(100 * Math.max(0, x.v)) / total}%` }} />)}
              </div>
              <dl className="mt-3 space-y-1.5 text-xs">
                {parts.map((x) => (
                  <div key={x.label} className="flex items-center justify-between">
                    <dt className="flex items-center gap-2 text-muted-foreground"><span className={`size-2 rounded-xs ${x.c}`} />{x.label}</dt>
                    <dd className="font-mono tabular-nums">{formatINR(x.v)}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-border pt-1.5">
                  <dt className="text-foreground font-medium">Cost to make</dt>
                  <dd className="font-mono tabular-nums font-semibold">{formatINR(b.manufacturing_cost)}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-sm border border-primary/40 bg-primary/[0.08] p-4">
              <div className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Customer pays</div>
              <output className="pd-display text-primary tabular-nums block" htmlFor="try-g try-h">{formatINR(b.final_price)}</output>
              {dirty && before.final_price !== b.final_price && (
                <div className="text-[11px] font-mono text-muted-foreground mt-1 text-right">
                  was {formatINR(before.final_price)} ({b.final_price > before.final_price ? "+" : ""}{formatINR(b.final_price - before.final_price)})
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
