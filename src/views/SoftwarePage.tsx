"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Code2, Inbox, Mail, Phone, RefreshCw, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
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

const questionnaireLabels: Record<string, string> = {
  project: "Project type",
  topic: "Service requested",
  goal: "Project goal",
  stage: "Current stage",
  tools: "Tools and technologies",
  budget: "Budget",
  date: "Preferred deadline",
  organisation: "Organisation",
};
const questionnaireOrder = ["project", "topic", "goal", "stage", "tools", "budget", "date", "organisation"];

function labelFor(key: string) {
  if (questionnaireLabels[key]) return questionnaireLabels[key];
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "Response";
}

function hasQuestionnaire(value: Json | undefined) {
  return value != null && value !== "" && (typeof value !== "object" || Object.keys(value).length > 0);
}

function QuestionnaireValue({ value, overview = false }: { value: Json | undefined; overview?: boolean }) {
  if (value === null || value === undefined || value === "") return <span className="text-muted-foreground">Not provided</span>;
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted-foreground">Not provided</span>;
    return <ul className="space-y-1 list-disc pl-5">{value.map((item, index) => <li key={index}><QuestionnaireValue value={item} /></li>)}</ul>;
  }
  if (typeof value === "object") {
    if (!Object.keys(value).length) return <span className="text-muted-foreground">Not provided</span>;
    const entries = Object.entries(value);
    if (overview) entries.sort(([a], [b]) => {
      const position = (key: string) => questionnaireOrder.includes(key) ? questionnaireOrder.indexOf(key) : questionnaireOrder.length;
      return position(a) - position(b);
    });
    return <dl className={overview ? "grid grid-cols-1 sm:grid-cols-2 bg-card rounded-md overflow-hidden border border-border" : "divide-y divide-border"}>{entries.map(([key, answer]) => (
      <div key={key} className={overview ? `bg-card p-4 sm:p-5 min-w-0 border-b border-border sm:border-r last:border-b-0 ${typeof answer === "object" && answer !== null || typeof answer === "string" && answer.length > 140 ? "sm:col-span-2" : ""}` : "py-3 first:pt-0 last:pb-0"}>
        <dt className="text-sm font-medium text-muted-foreground mb-1.5">{labelFor(key)}</dt>
        <dd className="text-sm leading-relaxed break-words"><QuestionnaireValue value={answer} /></dd>
      </div>
    ))}</dl>;
  }
  return <span className="whitespace-pre-wrap break-words">{typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)}</span>;
}

export function SoftwarePage() {
  const { orders, loading, loadError, reload, updatePrice } = useOrders("enquiry");
  const requested = useSearchParams().get("order");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  useEffect(() => { setQuoteOpen(false); }, [requested]);
  const detail = orders.find((order) => order.id === requested);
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

  if (requested) {
    return (
      <>
        <Link href="/software" className="pd-btn pd-btn-outline mb-4"><ArrowLeft /> All enquiries</Link>
        {detail && !loading && !loadError ? (
          <>
            <PageHeader title={projectTitle(detail)} subtitle={`${detail.customer_name} \u00b7 Received ${dateFormat.format(new Date(detail.created_at))}`}
              actions={<span className="inline-flex items-center px-3 py-2 rounded-md border border-border bg-card text-sm font-medium">{statusLabel[detail.status] ?? detail.status}</span>} />
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,25rem)] gap-4 items-start">
              <section className="df-module" aria-labelledby="questionnaire-heading">
                <header className="df-module-heading"><h2 id="questionnaire-heading">Project requirements</h2></header>
                <div className="p-4 sm:p-5">
                  {hasQuestionnaire(detail.enquiry_details) ? <QuestionnaireValue value={detail.enquiry_details} overview /> : <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{detail.notes || "No questionnaire submitted."}</p>}
                  {hasQuestionnaire(detail.enquiry_details) && detail.notes && (
                    <details className="mt-4 border-t border-border pt-4">
                      <summary className="cursor-pointer text-sm font-medium">Original submission notes</summary>
                      <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground leading-relaxed">{detail.notes}</p>
                    </details>
                  )}
                </div>
              </section>
              <aside className="space-y-4 min-w-0 order-first lg:order-last" aria-label="Customer and quote">
                <section className="df-paper p-5 border border-border" aria-label="Project quote">
                  <p className="pd-eyebrow">Quoted price</p>
                  <p className={hasQuote(detail) ? "font-mono text-3xl font-semibold tracking-tight break-words mt-2" : "font-display text-xl font-semibold mt-2"}>{hasQuote(detail) ? formatINR(Number(detail.quoted_price)) : "Awaiting quote"}</p>
                  <button className="pd-btn pd-btn-primary w-full mt-4" onClick={() => setQuoteOpen(true)}>{hasQuote(detail) ? "Edit quote" : "Set quote"}</button>
                </section>
                <section className="df-module" aria-labelledby="customer-heading">
                  <header className="df-module-heading"><h2 id="customer-heading">Customer</h2></header>
                  <div className="p-4 sm:p-5 space-y-3">
                    <p className="font-display text-lg font-semibold break-words">{detail.customer_name}</p>
                    {detail.customer_email && <p className="flex items-start gap-2.5 text-sm break-all"><Mail className="size-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden />{detail.customer_email}</p>}
                    {detail.customer_phone && <p className="flex items-center gap-2.5 text-sm break-words"><Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden />{detail.customer_phone}</p>}
                    {detail.delivery_address && <p className="text-sm whitespace-pre-wrap break-words">{detail.delivery_address}</p>}
                  </div>
                </section>
              </aside>
            </div>
            <PriceDialog open={quoteOpen} onOpenChange={setQuoteOpen} customer={detail.customer_name} current={Number(detail.quoted_price)} suggestions={[]} priceDescription={`Project quote for ${detail.customer_name}.`} onSave={(price) => updatePrice(detail.id, price)} />
          </>
        ) : (
          <section className="pd-card p-6" role={loadError ? "alert" : "status"}>
            <h1 className="pd-section-title">{loading ? "Loading enquiry..." : loadError ? "Could not load enquiry" : "Enquiry not found"}</h1>
            {loadError && <button className="pd-btn pd-btn-primary mt-4" onClick={() => void reload()}>Retry</button>}
          </section>
        )}
      </>
    );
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
                <Link href={`/software?order=${encodeURIComponent(order.id)}`} className="w-full text-left grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_10rem_10rem_auto] gap-3 items-center p-4 sm:px-5 hover:bg-raised transition-colors cursor-pointer"
                  aria-label={`View enquiry from ${order.customer_name}`}>
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="grid place-items-center size-10 rounded-md bg-raised border border-border text-holo shrink-0"><Code2 size={19} aria-hidden /></span>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-base break-words">{projectTitle(order)}</p>
                      <p className="text-sm text-muted-foreground break-words">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground mt-1">{dateFormat.format(new Date(order.created_at))}</p>
                    </div>
                  </div>
                  <div className="text-right sm:text-left">
                    <span className="inline-block py-1 px-2 rounded-md bg-raised border border-border text-xs text-foreground">{statusLabel[order.status] ?? order.status}</span>
                  </div>
                  <div className="text-sm font-mono sm:text-right text-primary">{hasQuote(order) ? formatINR(Number(order.quoted_price)) : "Awaiting quote"}</div>
                  <ArrowUpRight className="size-4 text-muted-foreground justify-self-end" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

    </>
  );
}

function projectTitle(order: Order) {
  const details = order.enquiry_details;
  if (details && typeof details === "object" && !Array.isArray(details) && typeof details.project === "string" && details.project.trim()) return details.project.trim();
  return order.item_description?.trim() || "Software project";
}

function Summary({ label, value }: { label: string; value: string | number }) {
  return <div className="p-4 sm:px-5 min-w-0 border-b border-border lg:border-b-0"><p className="pd-eyebrow">{label}</p><p className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight break-words">{value}</p></div>;
}
