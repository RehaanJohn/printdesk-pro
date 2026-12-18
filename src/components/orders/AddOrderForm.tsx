import { useEffect, useId, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { Building2, Calculator, TrendingDown, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOrders } from "@/hooks/useOrders";
import { usePricingRates } from "@/hooks/usePricingRates";
import { calculatePrice, formatINR } from "@/lib/pricing";
import { useAuth } from "@/components/auth/AuthProvider";

const TYPES = ["General", "Keychains", "Figurines", "Custom"];

const EMPTY = {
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
};

type Key = keyof typeof EMPTY;

/** The whole order on one screen: what and for whom on the left, the money working itself out on the right.
 *  Errors show after you leave a field (or try to save), never before you've typed. ⌘↵ saves. */
export function AddOrderForm() {
  const { create } = useOrders();
  const { rates } = usePricingRates();
  const { me } = useAuth();
  const router = useRouter();
  const first = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const [form, setForm] = useState(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [thenQueue, setThenQueue] = useState(false);

  useEffect(() => first.current?.focus(), []);

  const grams = parseFloat(form.filament_grams) || 0;
  const hours = parseFloat(form.print_hours) || 0;
  const pricing = calculatePrice({ filament_grams: grams, print_hours: hours }, rates);
  const autoCost = pricing.production_cost;
  const suggested = pricing.final_price;
  const cost = form.override_production_cost !== "" ? parseFloat(form.override_production_cost) || 0 : autoCost;
  const quoted = parseFloat(form.quoted_price) || 0;
  const profit = quoted - cost;
  const margin = quoted > 0 ? (profit / quoted) * 100 : 0;

  const set = <K extends Key>(k: K, v: (typeof EMPTY)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const blur = (k: Key) => () => setTouched((t) => ({ ...t, [k]: true }));

  const errors: Partial<Record<Key, string>> = {
    customer_name: !form.customer_name.trim() ? "Add who it's for" : "",
    item_description: !form.item_description.trim() ? "Say what's being printed" : "",
    filament_grams: grams < 0 ? "Can't be below 0" : "",
    print_hours: hours < 0 ? "Can't be below 0" : "",
    quoted_price: quoted <= 0 ? "Add the price you quoted" : "",
    outsourced_vendor: form.is_outsourced && !form.outsourced_vendor.trim() ? "Add who's printing it" : "",
  };
  const show = (k: Key) => ((touched[k] || tried) && errors[k]) || "";
  const valid = Object.values(errors).every((e) => !e);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setTried(true);
    if (!valid) {
      const bad = (Object.keys(errors) as Key[]).find((k) => errors[k]);
      formRef.current?.querySelector<HTMLElement>(`[name="${bad}"]`)?.focus();
      return;
    }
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
        // Outsourced prints skip pending and go straight to 'printing'
        status: form.is_outsourced ? "printing" : "pending",
        production_cost: cost,
        quoted_price: quoted,
        is_outsourced: form.is_outsourced,
        outsourced_vendor: form.is_outsourced ? form.outsourced_vendor.trim() : null,
      });
      if (thenQueue) return router.push("/queue");
      setForm(EMPTY);
      setTouched({});
      setTried(false);
      first.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const dueChips = [
    { label: "Today", d: 0 },
    { label: "Tomorrow", d: 1 },
    { label: "3 days", d: 3 },
    { label: "1 week", d: 7 },
  ];

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); }
      }}
      noValidate
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem] gap-4 items-start"
    >
      <div className="space-y-4 min-w-0">
        <Section n="1" title="Customer and item">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Customer" error={show("customer_name")}>
              {(id, describedBy) => (
                <input ref={first} id={id} name="customer_name" aria-describedby={describedBy} aria-invalid={!!show("customer_name")} className="pd-input" value={form.customer_name} onChange={(e) => set("customer_name", e.target.value)} onBlur={blur("customer_name")} autoComplete="off" placeholder="Name" />
              )}
            </Field>
            <Field label="Kind of job">
              {(id) => (
                <div id={id} role="radiogroup" aria-label="Kind of job" className="grid grid-cols-4 gap-1 p-1 rounded-sm border border-input bg-raised h-10">
                  {TYPES.map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={form.type === t} onClick={() => set("type", t)}
                      className={`rounded-xs font-display uppercase tracking-[0.08em] text-[10px] font-semibold transition-colors cursor-pointer ${form.type === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                      {t === "Keychains" ? "Keychain" : t === "Figurines" ? "Figurine" : t}
                    </button>
                  ))}
                </div>
              )}
            </Field>
            <Field label="What's being printed" error={show("item_description")} full>
              {(id, describedBy) => (
                <input id={id} name="item_description" aria-describedby={describedBy} aria-invalid={!!show("item_description")} className="pd-input" value={form.item_description} onChange={(e) => set("item_description", e.target.value)} onBlur={blur("item_description")} placeholder="Articulated dragon, 20 cm, matte black" />
              )}
            </Field>
          </div>
        </Section>

        <Section n="2" title="The print" hint="From the slicer. The cost and suggested price follow these.">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Filament" error={show("filament_grams")}>
              {(id, describedBy) => (
                <Unit unit="g"><input id={id} name="filament_grams" aria-describedby={describedBy} className="pd-input font-mono pr-8" type="number" inputMode="decimal" min="0" step="0.1" value={form.filament_grams} onChange={(e) => set("filament_grams", e.target.value)} onBlur={blur("filament_grams")} placeholder="0" /></Unit>
              )}
            </Field>
            <Field label="Print time" error={show("print_hours")}>
              {(id, describedBy) => (
                <Unit unit="h"><input id={id} name="print_hours" aria-describedby={describedBy} className="pd-input font-mono pr-8" type="number" inputMode="decimal" min="0" step="0.1" value={form.print_hours} onChange={(e) => set("print_hours", e.target.value)} onBlur={blur("print_hours")} placeholder="0" /></Unit>
              )}
            </Field>
          </div>

          <label className="mt-4 flex items-start gap-3 rounded-sm border border-border bg-raised/60 p-3 cursor-pointer hover:border-line transition-colors">
            <input type="checkbox" checked={form.is_outsourced} onChange={(e) => set("is_outsourced", e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-primary)]" />
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-medium"><Building2 className="size-4 text-primary" />Someone else prints it</span>
              <span className="block text-xs text-muted-foreground mt-0.5">Skips Pending and goes straight to Printing, under the vendor&apos;s name.</span>
            </span>
          </label>
          {form.is_outsourced && (
            <div className="mt-3 pd-fade-in">
              <Field label="Vendor" error={show("outsourced_vendor")}>
                {(id, describedBy) => (
                  <input id={id} name="outsourced_vendor" aria-describedby={describedBy} className="pd-input" value={form.outsourced_vendor} onChange={(e) => set("outsourced_vendor", e.target.value)} onBlur={blur("outsourced_vendor")} placeholder="Print shop or service" autoFocus />
                )}
              </Field>
            </div>
          )}
        </Section>

        <Section n="3" title="When and notes">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Due">
              {(id) => (
                <div className="space-y-2">
                  <input id={id} type="date" className="pd-input" value={form.due_date} onChange={(e) => set("due_date", e.target.value)} />
                  <div className="flex flex-wrap gap-1.5">
                    {dueChips.map((c) => {
                      const v = format(addDays(new Date(), c.d), "yyyy-MM-dd");
                      return (
                        <button key={c.label} type="button" onClick={() => set("due_date", form.due_date === v ? "" : v)}
                          className={`h-7 px-2.5 rounded-xs font-display uppercase tracking-[0.08em] text-[10px] font-semibold border transition-colors cursor-pointer ${form.due_date === v ? "border-primary bg-primary/12 text-primary" : "border-line bg-raised text-muted-foreground hover:text-foreground hover:border-brass"}`}>
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </Field>
            <Field label="Notes">
              {(id) => (
                <textarea id={id} className="pd-input min-h-[88px] resize-y" value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Colour, infill, finish, anything the printer should know" />
              )}
            </Field>
          </div>
        </Section>
      </div>

      {/* the money, always in view */}
      <aside className="pd-card pd-reticle overflow-hidden lg:sticky lg:top-[4.75rem]" aria-label="Price and profit">
        <div className="px-4 h-12 flex items-center border-b border-border border-t-2 border-t-primary bg-sidebar/45">
          <h2 className="pd-panel-title">Price</h2>
          <span className="ml-auto font-mono text-[11px] text-muted-foreground truncate">by {me?.name || me?.login?.split("@")[0] || "you"}</span>
        </div>
        <div className="p-4 space-y-4">
          <dl className="space-y-1.5 text-xs font-mono tabular-nums">
            <Row k="Filament" v={formatINR(pricing.filament_cost)} />
            <Row k="Machine" v={formatINR(pricing.machine_cost)} />
            <Row k="Electricity" v={formatINR(pricing.electricity_cost)} />
            <div className="border-t border-border pt-1.5"><Row k="Production cost" v={formatINR(autoCost)} strong /></div>
          </dl>

          <Field label="Cost override" hint={`auto ${formatINR(autoCost)}`}>
            {(id) => (
              <Rupee><input id={id} className="pd-input pl-7 font-mono" type="number" inputMode="decimal" min="0" step="0.1" value={form.override_production_cost} onChange={(e) => set("override_production_cost", e.target.value)} placeholder={autoCost.toFixed(2)} /></Rupee>
            )}
          </Field>

          <Field label="Quoted price" error={show("quoted_price")}>
            {(id, describedBy) => (
              <div className="space-y-1.5">
                <Rupee><input id={id} name="quoted_price" aria-describedby={describedBy} aria-invalid={!!show("quoted_price")} className="pd-input pl-7 font-mono text-base font-semibold" type="number" inputMode="decimal" min="0" step="1" value={form.quoted_price} onChange={(e) => set("quoted_price", e.target.value)} onBlur={blur("quoted_price")} placeholder="0" /></Rupee>
                {suggested > 0 && String(suggested) !== form.quoted_price && (
                  <button type="button" onClick={() => set("quoted_price", String(suggested))} className="flex items-center gap-1.5 text-[11px] text-primary hover:underline cursor-pointer">
                    <Calculator className="size-3" /> Use calculated price {formatINR(suggested)}
                  </button>
                )}
              </div>
            )}
          </Field>

          <div className="rounded-sm border border-border bg-background p-3">
            <div className="flex items-end justify-between">
              <div>
                <div className="pd-eyebrow">Profit</div>
                <div className={`mt-1 text-2xl font-semibold font-mono tabular-nums tracking-tight ${quoted ? (profit >= 0 ? "text-success" : "text-rose-300") : "text-muted-foreground/60"}`}>{formatINR(profit)}</div>
              </div>
              {quoted > 0 && (
                <span className={`flex items-center gap-1 text-xs font-mono font-semibold px-2 py-1 rounded-xs border ${profit >= 0 ? "bg-success/12 text-success border-success/30" : "bg-rose-500/15 text-rose-300 border-rose-500/35"}`}>
                  {profit >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                  {margin.toFixed(0)}%
                </span>
              )}
            </div>
            <div className="mt-2.5 h-1.5 rounded-xs bg-raised border border-border/60 overflow-hidden">
              <div className={`h-full transition-all duration-300 ${profit >= 0 ? "bg-success" : "bg-rose-500"}`} style={{ width: `${Math.min(100, Math.abs(margin))}%` }} />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="pd-btn pd-btn-primary w-full h-11 text-sm">
            {submitting ? "Saving…" : form.is_outsourced ? "Save outsourced order" : "Save order"}
            {!submitting && <span className="ml-1 flex gap-0.5 opacity-60"><span className="font-mono text-[11px]">⌘↵</span></span>}
          </button>
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <input type="checkbox" checked={thenQueue} onChange={(e) => setThenQueue(e.target.checked)} className="size-3.5 accent-[var(--color-primary)]" />
            Open the queue after saving
          </label>
        </div>
      </aside>
    </form>
  );
}

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="pd-card p-4 sm:p-5">
      <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-border">
        <span className="inline-grid place-items-center size-5 border border-line bg-raised font-mono text-[10px] font-semibold text-primary">{n}</span>
        <h2 className="pd-panel-title">{title}</h2>
        {hint && <span className="hidden sm:inline text-xs text-muted-foreground truncate ml-auto">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, error, hint, full }: { label: string; children: (id: string, describedBy?: string) => React.ReactNode; error?: string; hint?: string; full?: boolean }) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <div className="flex justify-between items-baseline gap-2">
        <label htmlFor={id} className="pd-label">{label}</label>
        {hint && <span className="text-[11px] font-mono text-muted-foreground mb-1.5">{hint}</span>}
      </div>
      {children(id, error ? errId : undefined)}
      {error && <div id={errId} className="text-[11px] text-rose-300 mt-1.5">{error}</div>}
    </div>
  );
}

function Unit({ unit, children }: { unit: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      {children}
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-muted-foreground pointer-events-none">{unit}</span>
    </div>
  );
}

function Rupee({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">₹</span>
      {children}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground font-sans">{k}</dt>
      <dd className={strong ? "text-foreground font-semibold" : "text-foreground/80"}>{v}</dd>
    </div>
  );
}
