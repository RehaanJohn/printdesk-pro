"use client";

import { useSearchParams } from "next/navigation";
import { Brain, Check, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatsyGate, Spinner } from "@/components/shop/ui";
import { useBatsyMe } from "@/hooks/useShop";
import { api, type BrainAction } from "@/lib/batsy";

interface Msg { role: "you" | "batsy"; text: string; by?: string; actions?: BrainAction[]; applied?: number[] }
const IDEAS_ADMIN = [
  "What should I print next, given the due dates?",
  "Why are my prints failing and what should I change?",
  "Is my pricing right for a 300 g, 14 hour functional part?",
  "Draft a WhatsApp message telling the customer their order is ready",
  "How did this month go?",
];
const IDEAS_STAFF = ["What's printing now?", "When will the next quote be done?", "Which orders are ready to deliver?"];

function describe(a: BrainAction): string {
  if (a.type === "reorder") return `Reorder the queue: ${(a.ids as number[]).join(" → ")}`;
  if (a.type === "price") return `Set order ${a.order} to ₹${a.price}`;
  if (a.type === "rate") return `Set ${a.key} to ${a.value}`;
  return `Note on order ${a.order}: ${a.text}`;
}

export function BrainPage() {
  return (
    <>
      <PageHeader title="Ask Batsy" subtitle="It sees the queue, orders, failures and, for the admin, the money. The local model takes quick questions; Claude on the workstation takes the hard ones." />
      <BatsyGate><Chat /></BatsyGate>
    </>
  );
}

function Chat() {
  const { isAdmin } = useBatsyMe();
  const params = useSearchParams();
  const qc = useQueryClient();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [claude, setClaude] = useState(false);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const loaded = useRef(false);

  useEffect(() => {
    try { setMsgs(JSON.parse(sessionStorage.getItem("df-brain") || "[]")); } catch { /* private mode */ }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try { sessionStorage.setItem("df-brain", JSON.stringify(msgs.slice(-40))); } catch { /* private mode */ }
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const ask = async (q: string) => {
    if (!q.trim() || busy) return;
    setText("");
    setBusy(true);
    setMsgs((m) => [...m, { role: "you", text: q }]);
    try {
      const r = await api<{ answer: string; by: string; actions: BrainAction[] }>("ask", { question: q, claude }, 9 * 60 * 1000);
      setMsgs((m) => [...m, { role: "batsy", text: r.answer || "(no answer)", by: r.by, actions: r.actions, applied: [] }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "batsy", text: (e as Error).message, by: "error" }]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const q = params.get("q");
    if (q && !asked.current) { asked.current = true; ask(q); }
  }, [params]); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = async (mi: number, ai: number, a: BrainAction) => {
    try {
      await api("brain/apply", { action: a });
      setMsgs((m) => m.map((x, i) => (i === mi ? { ...x, applied: [...(x.applied || []), ai] } : x)));
      qc.invalidateQueries({ queryKey: ["shop"] });
      toast.success("Done");
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <section className="pd-card pd-reticle flex flex-col h-[calc(100dvh-16rem)] min-h-[26rem] md:h-[calc(100dvh-14.5rem)] overflow-hidden" aria-label="Chat with Batsy">
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6" aria-live="polite">
        {msgs.length === 0 && (
          <div className="h-full flex flex-col justify-end">
            <div className="flex items-center gap-3 mb-4">
              <span className="size-9 bg-holo/12 border border-holo/35 grid place-items-center [clip-path:polygon(5px_0,100%_0,100%_calc(100%-5px),calc(100%-5px)_100%,0_100%,0_5px)]"><Brain className="size-4 text-holo" /></span>
              <div>
                <div className="font-display text-xs font-semibold uppercase tracking-[0.12em]">What do you want to know?</div>
                <div className="text-xs text-muted-foreground mt-0.5">Batsy answers from the live queue, orders and costs.</div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {(isAdmin ? IDEAS_ADMIN : IDEAS_STAFF).map((i) => (
                <button key={i} onClick={() => ask(i)} className="text-left text-[13px] rounded-sm border border-border bg-raised px-3.5 py-2.5 text-muted-foreground hover:text-foreground hover:border-brass hover:-translate-y-px transition-[color,border-color,transform] cursor-pointer">
                  {i}
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, mi) => (
          <div key={mi} className={m.role === "you" ? "flex justify-end" : "flex gap-3"}>
            {m.role === "you" ? (
              <div className="max-w-[80%] rounded-sm bg-raised border border-line px-3.5 py-2.5 text-sm whitespace-pre-wrap">{m.text}</div>
            ) : (
              <>
                <span className={`size-7 shrink-0 grid place-items-center border [clip-path:polygon(4px_0,100%_0,100%_calc(100%-4px),calc(100%-4px)_100%,0_100%,0_4px)] ${m.by === "error" ? "bg-rose-500/12 border-rose-500/35" : "bg-holo/10 border-holo/35"}`}>
                  <Brain className={`size-3.5 ${m.by === "error" ? "text-rose-300" : "text-holo"}`} />
                </span>
                <div className="min-w-0 max-w-[min(48rem,90%)]">
                  <div className="font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-1">
                    {m.by === "claude" ? "Claude · workstation" : m.by === "error" ? "Couldn't answer" : "Batsy · local"}
                  </div>
                  <div className={`text-sm whitespace-pre-wrap leading-relaxed ${m.by === "error" ? "text-rose-300" : "text-foreground/95"}`}>{m.text}</div>
                  {isAdmin && m.actions && m.actions.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {m.actions.map((a, ai) => {
                        const done = m.applied?.includes(ai);
                        return (
                          <button key={ai} disabled={done} onClick={() => apply(mi, ai, a)}
                                  className={`w-full text-left text-xs rounded-sm border px-3 h-9 flex items-center gap-2.5 transition-colors cursor-pointer ${done ? "border-border bg-muted text-muted-foreground" : "border-line bg-raised hover:border-primary/70"}`}>
                            {done ? <Check className="size-3.5 text-success" /> : <span className="font-display text-[10px] uppercase tracking-[0.1em] font-semibold text-primary-foreground bg-primary rounded-xs px-2 py-0.5">Apply</span>}
                            <span className="truncate font-mono">{describe(a)}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ))}
        {busy && (
          <div className="flex gap-3 items-center font-mono text-xs text-holo">
            <span className="size-7 rounded-xs bg-raised border border-holo/35 grid place-items-center"><Spinner className="!h-3.5 !w-3.5" /></span>
            {claude ? "Claude is working on it. This can take a minute." : "Thinking…"}
          </div>
        )}
        <div ref={end} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="border-t border-border p-3 sm:p-4 bg-sidebar/60">
        <div className="flex items-end gap-2 rounded-sm border border-line bg-raised p-1.5 focus-within:border-ring focus-within:shadow-[var(--focus-shadow)] transition-[border-color,box-shadow]">
          <label htmlFor="ask-batsy" className="sr-only">Ask Batsy</label>
          <textarea
            id="ask-batsy"
            rows={1}
            className="flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none focus-visible:outline-none max-h-40"
            value={text}
            onChange={(e) => { setText(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }}
            placeholder="Ask about orders, the queue, failures, prices…"
            disabled={busy}
          />
          <div className="flex p-0.5 rounded-xs border border-border bg-background shrink-0" role="radiogroup" aria-label="Who answers">
            {[{ v: false, l: "Local" }, { v: true, l: "Claude" }].map((o) => (
              <button key={o.l} type="button" role="radio" aria-checked={claude === o.v} onClick={() => setClaude(o.v)}
                title={o.v ? "Skip the local model and go straight to Claude" : "Batsy's local model first; Claude only when it's hard"}
                className={`h-8 px-2.5 rounded-xs font-display uppercase tracking-[0.09em] text-[10px] font-semibold transition-colors cursor-pointer ${claude === o.v ? "bg-raised text-primary border border-line" : "text-muted-foreground hover:text-foreground"}`}>
                {o.l}
              </button>
            ))}
          </div>
          <button className="pd-btn pd-btn-primary size-9 px-0 shrink-0" disabled={busy || !text.trim()} aria-label="Send"><Send /></button>
        </div>
        <div className="flex justify-between mt-2 px-1 font-mono text-[11px] text-muted-foreground">
          <span><span className="pd-kbd">↵</span> send · <span className="pd-kbd">⇧</span><span className="pd-kbd">↵</span> new line</span>
          {msgs.length > 0 && <button type="button" onClick={() => setMsgs([])} className="hover:text-foreground cursor-pointer">Clear chat</button>}
        </div>
      </form>
    </section>
  );
}
