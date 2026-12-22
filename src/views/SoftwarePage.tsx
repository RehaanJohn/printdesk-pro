"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Code2, Inbox, Mail, Phone, RefreshCw, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { RecordSheet } from "@/components/layout/RecordSheet";
import { PriceDialog } from "@/components/orders/PriceDialog";
import { useOrders } from "@/hooks/useOrders";
import { formatINR } from "@/lib/pricing";
import type { Order } from "@/lib/types";
import type { Json } from "@/integrations/supabase/types";

const filters = [
  { key: "all", label: "All enquiries" },
  { key: "unquoted", label: "Awaiting quote" },
  { key: "quoted", label: "Quoted" },
  { key: "closed", label: "Closed" },
] as const;

type Filter = (typeof filters)[number]["key"];

const statusLabel: Record<Order["status"], string> = {
  pending: "New enquiry",
  printing: "In progress",
  ready_for_delivery: "Ready",
  delivered: "Completed",
  cancelled: "Cancelled",
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const isClosed = (order: Order) => order.status === "delivered" || order.status === "cancelled";
const hasQuote = (order: Order) => Number(order.quoted_price) > 0;

function labelFor(key: string) {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "Response";
}

function hasQuestionnaire(value: Json | undefined) {
  return value != null && value !== "" && (typeof value !== "object" || Object.keys(value).length > 0);
}

function QuestionnaireValue({ value }: { value: Json | undefined }) {
  if (value === null || value === undefined || value === "") return <span className="text-muted-foreground">Not provided</span>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted-foreground">Not provided</span>;
    return <ul className="space-y-1 list-disc pl-5">{value.map((item, index) => <li key={index}><QuestionnaireValue value={item} /></li>)}</ul>;
  }
  if (typeof value === "object") {
    if (!Object.keys(value).length) return <span className="text-muted-foreground">Not provided</span>;
    return <dl className="divide-y divide-border">{Object.entries(value).map(([key, answer]) => (
      <div key={key} className="py-3 first:pt-0 last:pb-0">
        <dt className="text-xs font-medium text-muted-foreground mb-1">{labelFor(key)}</dt>
        <dd className="text-sm leading-relaxed break-words"><QuestionnaireValue value={answer} /></dd>
      </div>
    ))}</dl>;
  }
  return <span className="whitespace-pre-wrap break-words">{typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}</span>;
}

export function SoftwarePage() {
  const { orders, loading, loadError, reload, updatePrice } = useOrders("enquiry");
  const requested = useSearchParams().get("order");
  const [selected, setSelected] = useState<string | null | undefined>();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const detail = orders.find((order) => order.id === (selected === undefined ? requested : selected));
  const active = orders.filter((order) => !isClosed(order));
  const awaiting = active.filter((order) => !hasQuote(order));
  const quoted = active.filter(hasQuote);
  const total = quoted.reduce((sum, order) => sum + Number(order.quoted_price), 0);
  const displayed = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matches = !needle || [order.customer_name, order.customer_email, order.customer_phone, order.item_description, order.notes, JSON.stringify(order.enquiry_details ?? "")].some((value) => value?.toLowerCase().includes(needle));
      return matches && (filter === "all" || (filter === "closed" ? isClosed(order) : !isClosed(order) && (filter === "quoted" ? hasQuote(order) : !hasQuote(order))));
    }).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [orders, filter, search]);

  function closeDetail() {
    setSelected(null);
    setQuoteOpen(false);
    if (requested) {
      const url = new URL(window.location.href);
      url.searchParams.delete("order");
      window.history.replaceState(null, "", url);
    }
  }

  return (
    <>
      <PageHeader title="Software" subtitle="Website project enquiries, customer requirements and quotes."
        actions={<button className="pd-btn pd-btn-outline" disabled={loading} onClick={() => void reload()}><RefreshCw className={loading ? "animate-spin" : ""} /> Refresh</button>} />

      <section aria-label="Software enquiry overview" className="df-paper grid grid-cols-2 lg:grid-cols-4 overflow-hidden border border-border divide-x divide-border mb-4">
        <Summary label="Open enquiries" value={loading || loadError ? "—" : active.length} />
        <Summary label="Awaiting quote" value={loading || loadError ? "—" : awaiting.length} />
        <Summary label="Quoted" value={loading || loadError ? "—" : quoted.length} />
        <Summary label="Open quoted value" value={loading || loadError ? "—" : formatINR(total)} />
      </section>

      <section className="df-module" aria-label="Enquiry inbox">
        <header className="df-module-heading">
          <h2>Project enquiries</h2>
          <span className="text-sm font-mono">{loading || loadError ? "—" : displayed.length} shown</span>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-border">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Enquiry filter">
            {filters.map(({ key, label }) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`pd-btn ${filter === key ? "pd-btn-primary" : "pd-btn-outline"}`}>{label}</button>)}
          </div>
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search enquiries</span>
            <Search aria-hidden className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input className="pd-input pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search enquiries" />
          </label>
        </div>
        {loadError ? (
          <div role="alert" className="p-6 space-y-3">
            <h3 className="pd-section-title">Could not load enquiries</h3>
            <p className="text-sm text-muted-foreground">Check the workstation connection and retry.</p>
            <button className="pd-btn pd-btn-primary" onClick={() => void reload()}>Retry</button>
          </div>
        ) : loading ? (
          <div className="p-6 text-sm text-muted-foreground" role="status">Loading enquiries...</div>
        ) : displayed.length === 0 ? (
          <div className="p-4">
            <div className="pd-empty">
              <Inbox className="size-7 mb-3 text-muted-foreground" aria-hidden />
              <p>{orders.length ? "No matching enquiries" : "No software enquiries yet"}</p>
              <p className="text-sm text-muted-foreground mt-1">{orders.length ? "Change your search or filter." : "New requests from the website will appear here."}</p>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {displayed.map((order) => (
              <li key={order.id}>
                <button type="button" className="w-full text-left grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_10rem_10rem_auto] gap-3 items-center p-4 sm:px-5 hover:bg-raised transition-colors cursor-pointer"
                  onClick={() => { setSelected(order.id); setQuoteOpen(false); }} aria-label={`View enquiry from ${order.customer_name}`}>
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="grid place-items-center size-10 rounded-md bg-raised border border-border text-holo shrink-0"><Code2 size={19} aria-hidden /></span>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-base break-words">{order.item_description || "Software project"}</p>
                      <p className="text-sm text-muted-foreground break-words">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground mt-1">{dateFormat.format(new Date(order.created_at))}</p>
                    </div>
                  </div>
                  <div className="text-right sm:text-left">
                    <span className="inline-block py-1 px-2 rounded-md bg-raised border border-border text-xs text-foreground">{statusLabel[order.status] ?? order.status}</span>
                  </div>
                  <div className="text-sm font-mono sm:text-right text-primary">{hasQuote(order) ? formatINR(Number(order.quoted_price)) : "Awaiting quote"}</div>
                  <ArrowUpRight className="size-4 text-muted-foreground justify-self-end" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <RecordSheet open={!!detail} onOpenChange={(open) => { if (!open) closeDetail(); }} title={detail?.item_description || "Project enquiry"} description={detail?.customer_name}>
        {detail && (
          <div className="space-y-5">
            <section className="df-paper p-4 flex flex-wrap items-center justify-between gap-4">
              <div><p className="pd-eyebrow">Quoted price</p><p className="font-mono text-2xl font-semibold">{hasQuote(detail) ? formatINR(Number(detail.quoted_price)) : "Awaiting quote"}</p></div>
              <button className="pd-btn pd-btn-primary" onClick={() => setQuoteOpen(true)}>{hasQuote(detail) ? "Edit quote" : "Set quote"}</button>
            </section>
            <section className="pd-card p-4">
              <h3 className="pd-panel-title mb-3">Customer</h3>
              <p className="font-semibold break-words">{detail.customer_name}</p>
              {detail.customer_email && <p className="flex items-start gap-2 text-sm mt-2 break-all"><Mail className="size-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden />{detail.customer_email}</p>}
              {detail.customer_phone && <p className="flex items-center gap-2 text-sm mt-2 break-words"><Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden />{detail.customer_phone}</p>}
              {detail.delivery_address && <p className="text-sm mt-2 whitespace-pre-wrap break-words">{detail.delivery_address}</p>}
              <p className="text-xs text-muted-foreground mt-3">{statusLabel[detail.status] ?? detail.status} · Received {dateFormat.format(new Date(detail.created_at))}</p>
            </section>
            <section className="pd-card p-4">
              <h3 className="pd-panel-title mb-3">Project questionnaire</h3>
              {hasQuestionnaire(detail.enquiry_details) ? <QuestionnaireValue value={detail.enquiry_details} /> : <p className="text-sm whitespace-pre-wrap break-words">{detail.notes || "No questionnaire submitted."}</p>}
              {hasQuestionnaire(detail.enquiry_details) && detail.notes && (
                <details className="mt-4 border-t border-border pt-3">
                  <summary className="cursor-pointer text-sm font-medium">Original submission notes</summary>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{detail.notes}</p>
                </details>
              )}
            </section>
          </div>
        )}
      </RecordSheet>
      {detail && <PriceDialog open={quoteOpen} onOpenChange={setQuoteOpen} customer={detail.customer_name} current={Number(detail.quoted_price)} suggestions={[]} priceDescription={`Project quote for ${detail.customer_name}.`} onSave={(price) => updatePrice(detail.id, price)} />}
    </>
  );
}

function Summary({ label, value }: { label: string; value: string | number }) {
  return <div className="p-4 sm:px-5 min-w-0 border-b border-border lg:border-b-0"><p className="pd-eyebrow">{label}</p><p className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight break-words">{value}</p></div>;
}
