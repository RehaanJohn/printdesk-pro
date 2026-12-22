import type { ShopEvent } from "@/lib/batsy";

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

const eventLabels: Record<string, string> = {
  order: "New quote", order_edit: "Order updated", order_group: "Orders combined",
  order_delete: "Order deletion", upload: "Model uploaded", part_edit: "Print settings updated",
  part_removed: "Model removed", confirmed: "Order confirmed", reorder: "Production queue reordered",
  job_cancelled: "Job removed from queue", reprint: "Reprint queued", print: "Print started",
  print_start: "Print start request", print_pause: "Pause request", print_resume: "Resume request",
  print_cancel: "Cancel request", print_stop: "Stop request", failure_reason: "Print failure recorded",
  run_started: "Print started", run_done: "Print completed", run_failed: "Print failed",
  run_cancelled: "Print stopped", spool_low: "Filament running low", slice_failed: "Slicing failed",
  sliced: "Model sliced", linked: "Website order linked", sync_failed: "Website synchronization failed",
  web_order: "Website order", customer_msg: "Customer message", payment: "Payment",
  staff: "Staff permissions", ask: "Batsy request", denied: "Access denied", error: "Request failed",
  "orders.create": "Order creation", "orders.edit": "Order update", "orders.group": "Order grouping",
  "orders.link": "Website order link", "orders.deliver": "Delivery confirmation", "orders.cancel": "Order cancellation",
  "orders.delete": "Order deletion", "orders.pay": "Payment recording", "orders.collect": "Payment collection",
  "production.move": "Queue update", "production.batch": "Print batch", "production.start": "Print start request",
  "production.control": "Printer control", "production.reprint": "Reprint request", "production.log_failure": "Print failure record",
  "quote.options": "Quote settings", "quote.reprice": "Quote pricing", "quote.model": "Model quote",
  "cms.publish": "Catalogue publication", "social.approve": "Social post approval",
};

const groupLabels: Record<string, string> = { orders: "Orders", quote: "Quotes", production: "Production", reports: "Reports", admin: "Administration", cms: "Catalogue", social: "Social media", supply: "Supplies" };

function labelFor(kind: string) {
  if (eventLabels[kind]) return eventLabels[kind];
  const [group, action] = kind.split(".");
  if (action && groupLabels[group]) return `${groupLabels[group]} ${action.replace(/_/g, " ")}`;
  return "Workspace update";
}

function readableText(text: string) {
  return text
    .replace(/\[[a-f\d]{8,36}\]/gi, "")
    .replace(/\b(?:order|job|part|run|staff|ref):[\w.-]+\b/gi, "")
    .replace(/\b(?:order|job|run|part)\s+#?\d+\b/gi, (match) => match.split(/\s+/)[0])
    .replace(/\bPD-\d{4}-\d+\b/gi, "")
    .replace(/\b[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}\b/gi, "")
    .replace(/#[a-f\d]{8,}\b/gi, "")
    .replace(/\b[a-f\d]{12,}\b/gi, "")
    .replace(/\s+\{[\s\S]*$/, "")
    .replace(/\bhttps?:\/\/[^\s)]+/gi, "")
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/\bpart\(s\)/gi, "parts")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.:])/g, "$1")
    .replace(/^\s*[:;,.-]+|[:;,.-]+\s*$/g, "")
    .trim();
}

function activityEntry(event: ShopEvent) {
  const label = labelFor(event.kind);
  const audit = /^\[[a-f\d]{8,36}\]\s*([^\s:{]+)(?:\b|:)/i.exec(event.text || "");
  if (audit) {
    const outcome = audit[1].toLowerCase();
    const state = ({ completed: "Completed", accepted: "Accepted", queued: "Queued", drafted: "Drafted", recorded: "Recorded", deleted: "Deleted", sent: "Sent", refused: "Refused", denied: "Denied", failed: "Failed", bad: "Failed", crashed: "Failed" } as Record<string, string>)[outcome];
    let detail = "";
    const body = event.text.slice(event.text.indexOf("{"));
    if (event.text.includes("{") && outcome !== "denied" && outcome !== "bad" && outcome !== "crashed") {
      try {
        const fields = JSON.parse(body) as { title?: unknown; name?: unknown; say?: unknown; amount?: unknown };
        const description = fields.title ?? fields.name ?? fields.say;
        if (typeof description === "string") detail = readableText(description);
        else if (typeof fields.amount === "number" && Number.isFinite(fields.amount)) detail = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(fields.amount);
      } catch { /* Older audit records may contain truncated JSON. */ }
    }
    const completedTitle = ({ "orders.create": "Order created", "orders.edit": "Order updated", "orders.deliver": "Order delivered", "orders.cancel": "Order cancelled", "orders.delete": "Order deleted", "orders.pay": "Payment recorded", "cms.publish": "Catalogue published" } as Record<string, string>)[event.kind];
    const title = event.kind === "error" || event.kind === "denied" ? label
      : outcome === "completed" && completedTitle ? completedTitle : `${label}${state ? ` ${state.toLowerCase()}` : ""}`;
    return { title, detail };
  }
  if (["reorder", "order_edit", "order_group", "job_cancelled", "reprint", "linked", "sync_failed"].includes(event.kind)) return { title: label, detail: "" };
  if (event.kind === "part_edit") return { title: label, detail: readableText(event.text.split(":")[0]) };
  if (event.kind === "slice_failed") return { title: label, detail: readableText(event.text.split(":")[0]) };
  let detail = readableText(event.text || "");
  if (event.kind === "order") detail = detail.replace(/^New quote\s*:?\s*/i, "");
  if (event.kind === "ask") detail = detail.replace(/^Asked:\s*/i, "").split(" -> ")[0];
  if (event.kind === "upload") detail = detail.replace(/\badded to\s*$/i, "").trim();
  return { title: label, detail: detail === label ? "" : detail };
}

export function ActivityFeed({ events, limit = 5 }: { events?: ShopEvent[]; limit?: number }) {
  if (!events?.length) return <p className="text-sm text-muted-foreground">No recent workstation activity.</p>;
  return (
    <ol className="pd-activity">
      {events.slice(0, limit).map((event) => {
        const { title, detail } = activityEntry(event);
        const actor = event.who === "batsy" ? "Batsy" : event.who?.includes("@") ? event.who.split("@")[0].replace(/[._-]+/g, " ") : event.who;
        const date = event.t ? new Date(event.t * 1000) : null;
        return <li key={event.id}>
          <svg width="13" height="13" viewBox="0 0 12 12" fill="none" aria-hidden><circle cx="6" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.4" /></svg>
          <div className="min-w-0">
            <p className="pd-activity-title">{title}</p>
            {detail && <p className="pd-activity-detail">{detail}</p>}
            <p className="pd-activity-meta">{actor || "Workstation"}{date && Number.isFinite(date.getTime()) ? <> {"\u00b7"} <time dateTime={date.toISOString()}>{clock.format(date)}</time></> : null}</p>
          </div>
        </li>;
      })}
    </ol>
  );
}
