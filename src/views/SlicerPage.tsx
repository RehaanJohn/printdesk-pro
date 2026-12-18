"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Cpu, Link2, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatsyGate, Empty, Loading, Pill } from "@/components/shop/ui";
import { useShop, useShopAction } from "@/hooks/useShop";
import { ago, inr, type ShopOrder } from "@/lib/batsy";

const TABS = [
  { key: "", label: "All" },
  { key: "quote", label: "Quotes" },
  { key: "confirmed,printing", label: "In production" },
  { key: "ready", label: "Ready" },
  { key: "delivered", label: "Delivered" },
];
const KINDS = ["custom", "prototype", "functional", "miniature", "decor", "keychain", "lithophane", "repair"];

export function SlicerPage() {
  return (
    <>
      <PageHeader title="Slicer" subtitle="Drop in a customer's model: Batsy measures it, slices it with OrcaSlicer on the workstation and prices it. Confirm it and it joins the print queue." />
      <BatsyGate><SlicerList /></BatsyGate>
    </>
  );
}

function SlicerList() {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState("");
  const [find, setFind] = useState("");
  const [open, setOpen] = useState(params.get("new") === "1");
  const { data, isLoading } = useShop<{ orders: ShopOrder[] }>(`orders${tab ? `?status=${tab}` : ""}`, 8000);
  const create = useShopAction<Record<string, unknown>, ShopOrder>("orders");
  const [f, setF] = useState({ name: "", phone: "", email: "", title: "", due: "", notes: "", kind: "custom" });

  const list = useMemo(() => {
    const s = find.trim().toLowerCase();
    return (data?.orders || []).filter((o) => !s || [o.code, o.title, o.customer?.name, o.customer?.phone].join(" ").toLowerCase().includes(s));
  }, [data, find]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.title.trim()) return;
    const o = await create.mutateAsync({ customer: { name: f.name, phone: f.phone, email: f.email }, title: f.title,
                                         due: f.due, notes: f.notes, kind: f.kind });
    router.push(`/slicer/${o.id}`);
  };

  return (
    <div className="space-y-4">
      {open && (
        <form onSubmit={submit} className="pd-card pd-reticle overflow-hidden pd-pop-in">
          <div className="flex items-center gap-2.5 px-4 sm:px-5 h-12 border-b border-border bg-sidebar/50">
            <h2 className="pd-panel-title">New quote</h2>
            <span className="hidden sm:inline text-xs text-muted-foreground">You add the model files on the next screen.</span>
            <button type="button" onClick={() => setOpen(false)} className="ml-auto size-8 grid place-items-center rounded-xs text-muted-foreground hover:text-foreground hover:bg-raised" aria-label="Close"><X className="size-4" /></button>
          </div>
          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <L id="q-name" label="Customer"><input id="q-name" className="pd-input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Name" autoFocus /></L>
            <L id="q-phone" label="Phone"><input id="q-phone" className="pd-input font-mono" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></L>
            <L id="q-email" label="Email"><input id="q-email" className="pd-input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></L>
            <L id="q-title" label="What it is" wide><input id="q-title" className="pd-input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Drone frame arms, 4 pcs" /></L>
            <L id="q-kind" label="Type"><select id="q-kind" className="pd-input capitalize" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></L>
            <L id="q-due" label="Due · rush under 48 h"><input id="q-due" type="date" className="pd-input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></L>
            <L id="q-notes" label="Notes" wide><input id="q-notes" className="pd-input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Colour, finish, where it's used" /></L>
          </div>
          <div className="flex justify-end gap-2 px-4 sm:px-5 pb-4 sm:pb-5">
            <button type="button" className="pd-btn pd-btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="pd-btn pd-btn-primary" disabled={create.isPending || !f.name.trim() || !f.title.trim()}>
              {create.isPending ? "Creating…" : "Create and add models"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="flex gap-0.5 p-1 rounded-sm border border-border bg-card overflow-x-auto" role="tablist" aria-label="Filter by status">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
              className={`h-8 px-3 rounded-xs font-display uppercase tracking-[0.1em] text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${tab === t.key ? "bg-raised text-primary shadow-[inset_0_-2px_0_var(--color-primary)]" : "text-muted-foreground hover:text-foreground"}`}>{t.label}</button>
          ))}
        </div>
        <label className="relative sm:ml-auto sm:w-72">
          <span className="sr-only">Search quotes</span>
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input className="pd-input pl-9" placeholder="Code, customer, phone…" value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
        {!open && <button className="pd-btn pd-btn-primary" onClick={() => setOpen(true)}><Plus />New quote</button>}
      </div>

      {isLoading ? <Loading /> : list.length === 0 ? (
        <Empty icon={<Cpu className="size-7" />} title={find ? "No quote matches" : "Nothing here yet"} sub={find ? "Try a code, a name or a phone number." : "Start a quote, or press Slice on an order in the queue."} />
      ) : (
        <div className="pd-card overflow-hidden">
          <div className="hidden md:grid grid-cols-[7rem_minmax(0,1fr)_8.5rem_8rem_6rem_7rem] gap-4 px-4 h-10 items-center border-b border-line bg-sidebar pd-eyebrow">
            <span>Code</span><span>Job</span><span>Status</span><span>Parts</span><span>Updated</span><span className="text-right">Price</span>
          </div>
          <ul className="divide-y divide-border">
            {list.map((o) => {
              const done = o.jobs.reduce((t, j) => t + j.done_copies, 0);
              const all = o.jobs.reduce((t, j) => t + j.copies, 0);
              return (
                <li key={o.id}>
                  <Link href={`/slicer/${o.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[7rem_minmax(0,1fr)_8.5rem_8rem_6rem_7rem] gap-x-4 gap-y-1 px-4 py-3 items-center hover:bg-raised transition-colors">
                    <span className="hidden md:flex items-center gap-1.5 font-mono text-xs text-muted-foreground">{o.code}{o.external_id && <Link2 className="size-3 text-holo" aria-label="On the order board" />}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium truncate group-hover:text-primary transition-colors">{o.title}</span>
                      <span className="block text-xs text-muted-foreground truncate">
                        <span className="md:hidden font-mono">{o.code} · </span>{o.customer?.name || "No customer"}{o.due ? <span className="text-warning font-mono"> · due {o.due}</span> : ""}
                      </span>
                    </span>
                    <span className="hidden md:block"><Pill status={o.status} /></span>
                    <span className="hidden md:block text-xs text-muted-foreground font-mono tabular-nums">
                      {o.parts.length} part{o.parts.length === 1 ? "" : "s"}
                      {all > 0 && (
                        <span className="mt-1 block h-1.5 w-20 rounded-xs bg-raised border border-border/70 overflow-hidden"><span className="block h-full bg-holo" style={{ width: `${(100 * done) / all}%` }} /></span>
                      )}
                    </span>
                    <span className="hidden md:block font-mono text-[11px] text-muted-foreground">{ago(o.updated)}</span>
                    <span className="text-right">
                      <span className="block text-sm font-semibold font-mono tabular-nums text-primary">{inr(o.charge)}</span>
                      <span className="md:hidden"><Pill status={o.status} className="mt-1" /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function L({ id, label, children, wide }: { id: string; label: string; children: React.ReactNode; wide?: boolean }) {
  return <div className={wide ? "md:col-span-2" : ""}><label htmlFor={id} className="pd-label">{label}</label>{children}</div>;
}
