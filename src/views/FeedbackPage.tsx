"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, MessageSquareQuote, Star, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Empty, Loading } from "@/components/shop/ui";
import { useFeedback, type Feedback } from "@/hooks/useFeedback";

// The website's service slugs (dreamforge/src/content/services.ts).
const SERVICE: Record<string, string> = {
  "software": "Software",
  "ai-automation": "AI and automation",
  "electronics-iot": "Electronics and IoT",
  "robotics-drones": "Robotics and drones",
  "cad-product-design": "CAD and product design",
  "fabrication": "3D printing and fabrication",
};

const FILTERS: { label: string; test: (f: Feedback) => boolean }[] = [
  { label: "All", test: () => true },
  { label: "Ready to publish", test: (f) => f.may_publish && !f.published },
  { label: "On the website", test: (f) => f.published },
  { label: "Private", test: (f) => !f.may_publish },
];

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function FeedbackPage() {
  const { feedback, loading, failed, retry, publish, remove, busyId } = useFeedback();
  const [filter, setFilter] = useState(0);
  const shown = feedback.filter(FILTERS[filter].test);
  const average = feedback.length ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length : 0;

  return (
    <>
      <PageHeader title="Feedback" subtitle="What customers wrote on the website. Publish the ones you want shown; the site displays the newest six." />
      {loading ? <Loading /> : failed ? (
        <div role="alert" className="pd-card py-14 px-4 text-center">
          <p className="text-sm">Feedback couldn’t be loaded.</p>
          <button className="pd-btn pd-btn-outline mt-4" onClick={() => retry()}>Try again</button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Show">
              {FILTERS.map(({ label, test }, i) => (
                <button key={label} aria-pressed={filter === i} onClick={() => setFilter(i)}
                  className={`h-8 px-3 rounded-xs font-display uppercase tracking-[0.1em] text-[10px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${filter === i ? "border-primary bg-primary/12 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground hover:border-line"}`}>
                  {label} <span className="font-mono opacity-65 ml-1">{feedback.filter(test).length}</span>
                </button>
              ))}
            </div>
            {feedback.length > 0 && <p className="text-xs text-muted-foreground font-mono sm:ml-auto">{average.toFixed(1)} average from {feedback.length}</p>}
          </div>

          {shown.length === 0 ? (
            <div className="pd-card">
              <Empty icon={<MessageSquareQuote className="size-6" />} title={feedback.length ? "Nothing here" : "No feedback yet"}
                sub={feedback.length ? "Choose another filter to see the rest." : "When someone fills in the website’s feedback page, it shows up here."} />
            </div>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2">
              {shown.map((f) => (
                <FeedbackCard key={f.id} item={f} busy={busyId === f.id}
                  onPublish={() => publish({ id: f.id, published: !f.published })}
                  onDelete={() => { if (confirm(`Delete the feedback from ${f.name}? This can’t be undone.`)) remove(f.id); }} />
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

function FeedbackCard({ item: f, busy, onPublish, onDelete }: { item: Feedback; busy: boolean; onPublish: () => void; onDelete: () => void }) {
  return (
    <li className={`pd-card flex flex-col ${f.published ? "border-success/50" : ""}`}>
      <div className="p-4 sm:p-5 flex-1 min-w-0">
        <div className="flex items-center justify-between gap-3">
          <span className="flex gap-0.5 text-primary" role="img" aria-label={`${f.rating} out of 5`}>
            {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= f.rating ? "fill-current" : "opacity-30"}`} strokeWidth={1.6} aria-hidden />)}
          </span>
          <time dateTime={f.created_at} className="font-mono text-[11px] text-muted-foreground">{day.format(new Date(f.created_at))}</time>
        </div>
        <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap break-words">{f.message}</p>
        <p className="mt-3 text-sm font-medium break-words">{[f.name, f.organisation].filter(Boolean).join(", ")}</p>
        {f.service && <p className="text-xs text-muted-foreground mt-0.5">{SERVICE[f.service] ?? f.service}</p>}
      </div>
      <div className="flex items-center gap-2 px-4 sm:px-5 py-3 border-t border-border">
        {f.may_publish ? (
          <button className={`pd-btn ${f.published ? "pd-btn-outline" : "pd-btn-primary"}`} disabled={busy} onClick={onPublish}>
            {f.published ? <><EyeOff /> Hide from website</> : <><Eye /> Publish</>}
          </button>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Lock className="size-3.5 shrink-0" aria-hidden /> They asked to keep this private</p>
        )}
        <div className="ml-auto flex gap-1">
          {f.email && <a className="pd-icon-button" href={`mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent("Your feedback to DreamForge")}`} title={`Reply to ${f.email}`} aria-label={`Reply to ${f.name}`}><Mail size={16} aria-hidden /></a>}
          <button className="pd-icon-button hover:text-rose-300" disabled={busy} onClick={onDelete} title="Delete" aria-label={`Delete feedback from ${f.name}`}><Trash2 size={16} aria-hidden /></button>
        </div>
      </div>
    </li>
  );
}
