"use client";

import { wsUrl } from "@/lib/workstation";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Box, CheckCircle2, Cpu, Link2, RefreshCw, SlidersHorizontal, Trash2, Truck, Upload, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { rememberRecord } from "@/components/layout/recentRecords";
import { Bar, BatsyGate, Loading, Panel, PanelTitle, Pill, Spinner } from "@/components/shop/ui";
import { useBatsyMe, useShop, useShopAction } from "@/hooks/useShop";
import { grams, hrs, inr, uploadModel, type Options, type Part, type ShopOrder } from "@/lib/batsy";
import { supabase } from "@/integrations/supabase/client";
import { websiteRequest } from "@/lib/websiteOrders.mjs";
import { WebsiteOrderDetails } from "@/components/orders/WebsiteOrderDetails";
import type { Order } from "@/lib/types";

interface Presets { processes: string[]; default: string; materials: string[]; slicer_ready: boolean; bed: number[] }

export function SlicerOrderPage() {
  return <BatsyGate><OrderView /></BatsyGate>;
}

function OrderView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { isAdmin, me } = useBatsyMe();
  const [fast, setFast] = useState(false);
  const { data: o, isLoading, error } = useShop<ShopOrder>(`order?id=${id}`, fast ? 2500 : 10000);
  const { data: boardOrder } = useQuery({
    queryKey: ["slicer-board-order", o?.external_id],
    enabled: !!o?.external_id,
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("id", o!.external_id!).single();
      if (error) throw error;
      return data as unknown as Order;
    },
  });
  const website = boardOrder ? websiteRequest(boardOrder) : null;
  const { data: presets } = useShop<Presets>("presets");
  const act = useShopAction("order");
  const [uploads, setUploads] = useState<{ name: string; pct: number; error?: string }[]>([]);
  const [drop, setDrop] = useState({ material: "PLA", qty: 1 });
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const recordId = o?.id;
  const recordTitle = o?.title;
  const recordCode = o?.code;
  const login = me?.login;

  useEffect(() => {
    if (login && recordId !== undefined && recordTitle && recordCode) {
      rememberRecord(login, { href: `/slicer/${recordId}`, label: recordTitle, detail: recordCode });
    }
  }, [login, recordCode, recordId, recordTitle]);

  useEffect(() => {
    setFast(!!o?.parts.some((p) => ["new", "estimating", "slicing"].includes(p.status)) ||
            !!o?.jobs.some((j) => ["slicing", "printing"].includes(j.status)));
  }, [o]);

  const send = useCallback(async (files: FileList | File[]) => {
    if (!o) return;
    for (const file of Array.from(files)) {
      setUploads((u) => [...u, { name: file.name, pct: 0 }]);
      try {
        await uploadModel(o.id, file, drop.qty, { material: drop.material }, (pct) =>
          setUploads((u) => u.map((x) => (x.name === file.name ? { ...x, pct } : x))));
        setUploads((u) => u.filter((x) => x.name !== file.name));
        qc.invalidateQueries({ queryKey: ["shop"] });
      } catch (e) {
        setUploads((u) => u.map((x) => (x.name === file.name ? { ...x, error: (e as Error).message } : x)));
      }
    }
  }, [o, drop, qc]);

  if (isLoading) return <Loading />;
  if (error || !o) return <Panel><p className="text-sm text-rose-300">{error?.message || "No such order."}</p></Panel>;

  const editable = ["quote", "confirmed", "printing"].includes(o.status);
  const q = o.quote;
  const stillSlicing = o.parts.some((p) => ["new", "estimating", "slicing"].includes(p.status));

  return (
    <div className="space-y-5">
      <div className="relative flex flex-col lg:flex-row lg:items-end gap-4 justify-between pb-5 border-b border-border">
        <div>
          <Link href="/slicer" className="font-display text-[11px] uppercase tracking-[0.14em] text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 mb-2.5"><ArrowLeft className="size-3" />Slicer</Link>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs text-brass">{o.code}</span>
            <Pill status={o.status} />
            {o.external_id && <span className="text-[11px] text-holo inline-flex items-center gap-1"><Link2 className="size-3" />on the order board</span>}
          </div>
          <h1 className="font-display text-[22px] sm:text-2xl font-medium uppercase tracking-[0.09em] mt-2">{o.title}</h1>
          <p className="text-[13px] text-muted-foreground mt-1">
            {o.customer?.name || "No customer"}{o.customer?.phone ? ` · ${o.customer.phone}` : ""}{o.due ? ` · due ${o.due}` : ""}{o.created_by ? ` · by ${o.created_by}` : ""}
          </p>
          {!website && o.notes && <p className="text-[13px] text-muted-foreground mt-2 rounded-xs border border-border bg-card px-3 py-2 max-w-prose whitespace-pre-wrap">{o.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {o.status === "quote" && (
            <button className="pd-btn pd-btn-primary" disabled={!o.parts.length || act.isPending}
                    title={stillSlicing ? "You can confirm now: Batsy finishes slicing and queues it with these settings" : ""}
                    onClick={() => act.mutate({ id: o.id, action: "confirm" })}>
              <CheckCircle2 />Confirm and queue
            </button>
          )}
          {o.status === "ready" && (
            <button className="pd-btn pd-btn-primary" onClick={() => act.mutate({ id: o.id, action: "deliver" })}><Truck />Mark delivered</button>
          )}
          {!["delivered", "cancelled"].includes(o.status) && (
            <button className="pd-btn pd-btn-ghost" onClick={() => confirm(`Cancel ${o.code}? Queued jobs are removed.`) && act.mutate({ id: o.id, action: "cancel" })}>
              <XCircle />Cancel order
            </button>
          )}
          {isAdmin && (
            <button className="pd-btn pd-btn-ghost text-rose-300 w-9 px-0" title="Delete for good" aria-label="Delete order"
                    onClick={async () => { if (confirm(`Delete ${o.code}?`)) { await act.mutateAsync({ id: o.id, action: "delete" }); router.push("/slicer"); } }}>
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          {website && boardOrder && <Panel><PanelTitle right={<Link href={`/queue?order=${boardOrder.id}`} className="text-xs text-muted-foreground hover:text-foreground">View request</Link>}>Website request</PanelTitle><WebsiteOrderDetails order={boardOrder} /></Panel>}
          {editable && (
            <div
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}
              className={`pd-holo-bay rounded-sm border border-dashed p-4 sm:p-5 transition-colors ${over ? "border-holo bg-holo/[0.1] ring-1 ring-holo/40" : "border-holo/35 hover:border-holo/70"}`}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="size-10 bg-holo/12 text-holo border border-holo/35 grid place-items-center shrink-0 [clip-path:polygon(5px_0,100%_0,100%_calc(100%-5px),calc(100%-5px)_100%,0_100%,0_5px)]"><Upload className="size-5" /></div>
                <div className="flex-1">
                  <div className="font-display text-xs font-semibold uppercase tracking-[0.11em] text-foreground">Drop STL, 3MF, OBJ or STEP files</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Batsy reads each one at once, then slices it with OrcaSlicer on the workstation.{presets && !presets.slicer_ready ? " (The slicer isn't set up there yet: estimates only.)" : ""}</div>
                </div>
                <select aria-label="Material" className="pd-input sm:w-28" value={drop.material} onChange={(e) => setDrop({ ...drop, material: e.target.value })}>
                  {(presets?.materials || ["PLA", "PETG"]).map((m) => <option key={m}>{m}</option>)}
                </select>
                <input type="number" min={1} aria-label="Copies" className="pd-input sm:w-20 font-mono" value={drop.qty} title="Copies"
                       onChange={(e) => setDrop({ ...drop, qty: Math.max(1, Number(e.target.value) || 1) })} />
                <button className="pd-btn pd-btn-ghost" onClick={() => fileRef.current?.click()}>Choose files</button>
                <input ref={fileRef} type="file" multiple accept=".stl,.3mf,.obj,.step,.stp" hidden onChange={(e) => e.target.files && send(e.target.files)} />
              </div>
              {uploads.map((u) => (
                <div key={u.name} className="mt-3">
                  <div className="flex justify-between text-xs mb-1 font-mono"><span>{u.name}</span><span className={u.error ? "text-rose-300" : "text-holo"}>{u.error || `${u.pct}%`}</span></div>
                  {!u.error && <Bar pct={u.pct} tone="bg-holo" />}
                </div>
              ))}
            </div>
          )}

          {o.parts.map((p) => <PartCard key={p.id} part={p} presets={presets} editable={editable} />)}
          {editable && <ManualPart orderId={o.id} />}
        </div>

        <div className="space-y-4 xl:sticky xl:top-[4.75rem]">
          <Panel className="pd-reticle border-t-2 border-t-primary">
            <PanelTitle right={stillSlicing ? <span className="font-mono text-xs text-holo flex items-center gap-1.5"><Spinner className="!h-3.5 !w-3.5" />slicing</span> : null}>Price</PanelTitle>
            {q && o.parts.length ? (
              <div className="space-y-2 text-sm">
                {o.parts.map((p, i) => q.lines[i] && (
                  <Row key={p.id} k={`${p.name} × ${p.qty}`} v={inr(q.lines[i].manufacturing)} sub={`${grams(q.lines[i].grams)} · ${hrs(q.lines[i].hours)} · ${p.numbers.how}`} />
                ))}
                <Row k="Packaging" v={inr(q.packaging)} />
                <Row k="Costs to make" v={inr(q.manufacturing)} muted />
                <Row k={`Margin ${q.margin_pct}%${q.rush ? " + rush" : ""}${q.discount ? ` − ${inr(q.discount)}` : ""}`} v="" muted />
                <div className="border-t border-border pt-3 flex items-end justify-between">
                  <span className="pd-eyebrow">{o.status === "quote" ? "Quote" : "Agreed"}</span>
                  <span className="font-display text-3xl font-medium tabular-nums tracking-tight text-primary">{inr(o.charge)}</span>
                </div>
                {o.status !== "quote" && Math.abs(q.price - o.charge) >= 1 && (
                  <p className="text-xs text-warning font-mono">With the current settings it would be {inr(q.price)}.</p>
                )}
                {isAdmin && <Row k="Profit" v={inr(o.charge - q.manufacturing)} muted />}
                <p className="text-[11px] text-muted-foreground">Rates come from the Pricing page.</p>
                {website && o.status === "quote" && <p className="text-xs text-muted-foreground">This slicer quote covers the imported model production. Review any catalogue items, design work, finishing, or delivery charges before confirming the final price.</p>}
              </div>
            ) : <p className="text-sm text-muted-foreground">Add a model.</p>}
            {isAdmin && <AdminMoney o={o} />}
          </Panel>

          {o.jobs.length > 0 && (
            <Panel>
              <PanelTitle right={<Link href="/printer" className="text-xs text-muted-foreground hover:text-foreground">Printer</Link>}>Production</PanelTitle>
              <ul className="space-y-3">
                {o.jobs.map((j) => (
                  <li key={j.id}>
                    <div className="flex items-center justify-between text-sm gap-2"><span className="truncate">{j.part}</span><Pill status={j.status} /></div>
                    <div className="text-xs text-muted-foreground mt-1">{j.done_copies}/{j.copies} printed · {j.per_plate} per plate{j.note ? ` · ${j.note}` : ""}</div>
                    <div className="mt-1.5"><Bar pct={(100 * j.done_copies) / (j.copies || 1)} /></div>
                  </li>
                ))}
              </ul>
              {isAdmin && (o.spent || o.lost) ? (
                <div className="text-xs text-muted-foreground mt-4">Printing cost so far {inr(o.spent)}{o.lost ? <span className="text-rose-300"> · lost to failures {inr(o.lost)}</span> : null}</div>
              ) : null}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, sub, muted }: { k: string; v: string; sub?: string; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <div className={muted ? "text-muted-foreground" : ""}>{k}{sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}</div>
      <div className={`font-mono ${muted ? "text-muted-foreground" : ""}`}>{v}</div>
    </div>
  );
}

function AdminMoney({ o }: { o: ShopOrder }) {
  const act = useShopAction("order");
  const [price, setPrice] = useState(o.price_override != null ? String(o.price_override) : "");
  const [disc, setDisc] = useState(String(o.discount || ""));
  return (
    <div className="mt-4 pt-4 border-t border-border space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div><label className="pd-label">Your price</label><input className="pd-input font-mono" placeholder={String(Math.round(o.price))} value={price} onChange={(e) => setPrice(e.target.value)} /></div>
        <div><label className="pd-label">Discount ₹</label><input className="pd-input font-mono" value={disc} onChange={(e) => setDisc(e.target.value)} /></div>
      </div>
      <div className="flex gap-2">
        <button className="pd-btn pd-btn-ghost flex-1" onClick={() => act.mutate({ id: o.id, action: "edit", price_override: price === "" ? null : Number(price), discount: Number(disc) || 0 })}>Save</button>
        <button className="pd-btn pd-btn-ghost" title="Price again from the current settings" onClick={() => act.mutate({ id: o.id, action: "reprice" })}><RefreshCw className="size-4" /></button>
      </div>
    </div>
  );
}

const LAYERS = [0.08, 0.12, 0.16, 0.2, 0.24, 0.28];

function PartCard({ part: p, presets, editable }: { part: Part; presets?: Presets; editable: boolean }) {
  const set = useShopAction("part");
  const [opt, setOpt] = useState<Options>(p.options);
  const [qty, setQty] = useState(p.qty);
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpt(p.options); setQty(p.qty); }, [p.options, p.qty]);
  const e = p.estimate || {};
  const s = p.slice;
  const busy = ["new", "estimating", "slicing"].includes(p.status);
  const dirty = JSON.stringify(opt) !== JSON.stringify(p.options) || qty !== p.qty;
  const o = (k: keyof Options, v: unknown) => setOpt({ ...opt, [k]: v === "" ? undefined : v });

  return (
    <div className="pd-card overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className="sm:w-52 h-44 sm:h-auto bg-background border-b sm:border-b-0 sm:border-r border-border grid place-items-center shrink-0 relative">
          {p.has_preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={wsUrl(`/api/batsy/part/preview?id=${p.id}&k=${p.slice_key}`)} alt={`${p.name} sliced`} className="w-full h-full object-cover" />
          ) : busy ? (
            <div className="flex flex-col items-center gap-2 font-mono text-xs text-holo"><Spinner />{p.status === "slicing" ? "Slicing…" : "Reading…"}</div>
          ) : <Box className="size-9 text-brass/65" />}
          {p.has_preview && busy && <div className="absolute top-2 left-2 font-mono text-[11px] bg-background/90 border border-holo/35 rounded-xs px-2 py-0.5 text-holo">re-slicing…</div>}
        </div>
        <div className="flex-1 p-4 space-y-3 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium truncate">{p.name} <span className="text-muted-foreground">× {p.qty}</span></div>
              <div className="text-xs text-muted-foreground truncate">{p.file_name || "no file"}{e.size_mm ? ` · ${e.size_mm.join(" × ")} mm` : ""}{opt.material ? ` · ${opt.material}${opt.color ? " " + opt.color : ""}` : ""}</div>
            </div>
            <Pill status={p.status} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Num label="Filament / copy" v={grams(p.numbers.grams)} how={p.numbers.how} />
            <Num label="Time / copy" v={s?.time && p.numbers.how === "sliced" ? s.time : hrs(p.numbers.hours)} how={p.numbers.how} />
            <Num label="Cost / copy" v={p.cost ? inr(p.cost.each) : "–"} how={p.cost ? `${inr(p.cost.material / p.qty)} filament` : ""} />
          </div>
          {(e.warnings?.length || p.error) ? (
            <div className="space-y-1">
              {e.warnings?.map((w) => <div key={w} className="text-xs text-warning flex gap-1.5"><AlertTriangle className="size-3.5 shrink-0 mt-px" />{w}</div>)}
              {p.error && <div className="text-xs text-rose-300 flex gap-1.5"><AlertTriangle className="size-3.5 shrink-0 mt-px" />{p.error}</div>}
            </div>
          ) : null}
          {s?.decided?.length ? <div className="text-xs text-muted-foreground flex gap-1.5"><Cpu className="size-3.5 shrink-0 mt-px text-holo" />Batsy chose {s.decided.join(", ")}.</div> : null}
          {editable && (
            <div className="flex gap-2">
              <button className="pd-btn pd-btn-ghost text-xs" onClick={() => setOpen((x) => !x)}><SlidersHorizontal className="size-3.5" />{open ? "Hide settings" : "Print settings"}</button>
              {p.file_name && <button className="pd-btn pd-btn-ghost text-xs" onClick={() => set.mutate({ id: p.id, action: "reslice" })} title="Slice again"><RefreshCw className="size-3.5" /></button>}
              <button className="pd-btn pd-btn-ghost text-xs text-rose-300 ml-auto" onClick={() => confirm(`Remove ${p.name}?`) && set.mutate({ id: p.id, action: "remove" })}><Trash2 className="size-3.5" /></button>
            </div>
          )}
        </div>
      </div>
      {open && editable && (
        <div className="border-t border-border bg-background/40 p-4 grid grid-cols-2 md:grid-cols-4 gap-3 pd-fade-in">
          <F label="Copies"><input type="number" min={1} className="pd-input font-mono" value={qty} onChange={(ev) => setQty(Math.max(1, Number(ev.target.value) || 1))} /></F>
          <F label="Material"><select className="pd-input" value={opt.material || "PLA"} onChange={(ev) => o("material", ev.target.value)}>{(presets?.materials || ["PLA"]).map((m) => <option key={m}>{m}</option>)}</select></F>
          <F label="Colour"><input className="pd-input" value={opt.color || ""} onChange={(ev) => o("color", ev.target.value)} placeholder="Black" /></F>
          <F label="Preset"><select className="pd-input" value={opt.process || ""} onChange={(ev) => o("process", ev.target.value)}>
            <option value="">{presets?.default || "default"} (default)</option>{presets?.processes.map((x) => <option key={x}>{x}</option>)}</select></F>
          <F label="Layer height"><select className="pd-input" value={opt.layer_height ?? ""} onChange={(ev) => o("layer_height", ev.target.value ? Number(ev.target.value) : "")}>
            <option value="">preset</option>{LAYERS.map((l) => <option key={l} value={l}>{l} mm</option>)}</select></F>
          <F label={`Infill ${opt.infill ?? "preset"}${opt.infill != null ? "%" : ""}`}>
            <input type="range" min={0} max={100} step={5} value={opt.infill ?? 15} onChange={(ev) => o("infill", Number(ev.target.value))} className="w-full accent-[var(--color-primary)] mt-3" /></F>
          <F label="Walls"><input type="number" min={1} max={12} className="pd-input font-mono" value={opt.walls ?? ""} placeholder="preset" onChange={(ev) => o("walls", ev.target.value ? Number(ev.target.value) : "")} /></F>
          <F label="Scale %"><input type="number" min={1} max={1000} className="pd-input font-mono" value={opt.scale_pct ?? ""} placeholder="100" onChange={(ev) => o("scale_pct", ev.target.value ? Number(ev.target.value) : "")} /></F>
          <F label="Supports"><Seg v={opt.supports || "auto"} set={(v) => o("supports", v)} opts={["auto", "on", "off"]} /></F>
          <F label="Brim"><Seg v={opt.brim || "auto"} set={(v) => o("brim", v)} opts={["auto", "on", "off"]} /></F>
          <F label="Orientation"><Seg v={opt.orient || "as_sent"} set={(v) => o("orient", v)} opts={["as_sent", "auto"]} labels={{ as_sent: "as sent", auto: "Batsy" }} /></F>
          <F label="Per plate"><input type="number" min={1} className="pd-input font-mono" value={opt.per_plate ?? ""} placeholder="auto" onChange={(ev) => o("per_plate", ev.target.value ? Number(ev.target.value) : "")} /></F>
          <F label="Design hours"><input type="number" min={0} step={0.5} className="pd-input font-mono" value={opt.design_hours ?? ""} placeholder="0" onChange={(ev) => o("design_hours", ev.target.value ? Number(ev.target.value) : "")} /></F>
          <div className="col-span-2 md:col-span-3 flex items-end justify-end gap-2">
            <button className="pd-btn pd-btn-ghost" disabled={!dirty} onClick={() => { setOpt(p.options); setQty(p.qty); }}>Undo</button>
            <button className="pd-btn pd-btn-primary" disabled={!dirty || set.isPending}
                    onClick={() => { set.mutate({ id: p.id, action: "set", options: opt, qty }); toast("Batsy is re-slicing it with these settings."); }}>
              Apply & re-slice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Num({ label, v, how }: { label: string; v: string; how?: string }) {
  return (
    <div className="rounded-sm bg-raised border border-border px-3 py-2">
      <div className="pd-eyebrow !text-[10px]">{label}</div>
      <div className="font-mono text-sm font-semibold tabular-nums mt-1">{v}</div>
      {how && <div className={`font-mono text-[10px] mt-0.5 ${how === "sliced" ? "text-holo" : "text-muted-foreground"}`}>{how}</div>}
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="pd-label">{label}</label>{children}</div>;
}

function Seg({ v, set, opts, labels = {} }: { v: string; set: (v: string) => void; opts: string[]; labels?: Record<string, string> }) {
  return (
    <div className="flex h-10 rounded-sm border border-input bg-raised p-0.5">
      {opts.map((x) => (
        <button key={x} type="button" onClick={() => set(x)} className={`flex-1 font-display uppercase tracking-[0.08em] text-[10px] font-semibold rounded-xs transition-colors cursor-pointer ${v === x ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{labels[x] || x}</button>
      ))}
    </div>
  );
}

function ManualPart({ orderId }: { orderId: number }) {
  const add = useShopAction("part");
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", grams: "", hours: "", qty: "1" });
  if (!open) {
    return <button className="pd-btn pd-btn-ghost w-full border-dashed text-muted-foreground" onClick={() => setOpen(true)}>+ Add a part without a file (your own grams and hours)</button>;
  }
  return (
    <Panel>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
        <div className="col-span-2"><label className="pd-label">Part</label><input className="pd-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="pd-label">Grams each</label><input className="pd-input font-mono" value={f.grams} onChange={(e) => setF({ ...f, grams: e.target.value })} /></div>
        <div><label className="pd-label">Hours each</label><input className="pd-input font-mono" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></div>
        <div><label className="pd-label">Copies</label><input className="pd-input font-mono" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></div>
        <div className="col-span-2 md:col-span-5 flex justify-end gap-2">
          <button className="pd-btn pd-btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          <button className="pd-btn pd-btn-primary" disabled={!f.name} onClick={() => { add.mutate({ action: "manual", order: orderId, name: f.name, grams: Number(f.grams) || 0, hours: Number(f.hours) || 0, qty: Number(f.qty) || 1 }); setOpen(false); }}>Add</button>
        </div>
      </div>
    </Panel>
  );
}
