"use client";

import { useSearchParams } from "next/navigation";
import { Brain, Check, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatsyGate, Panel, Spinner } from "@/components/shop/ui";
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
    <AppShell>
      <PageHeader title="Ask Batsy" subtitle="It sees the print queue, orders, failures and (for the admin) the money. The local model answers quick questions; Claude on the workstation takes the hard ones." />
      <BatsyGate><Chat /></BatsyGate>
    </AppShell>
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
    <Panel className="min-h-[55vh] flex flex-col">
      <div className="flex-1 space-y-5">
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {(isAdmin ? IDEAS_ADMIN : IDEAS_STAFF).map((i) => (
              <button key={i} onClick={() => ask(i)} className="text-xs rounded-full border border-border px-3 py-1.5 text-muted-foreground hover:text-foreground hover:border-primary/50">{i}</button>
            ))}
          </div>
        )}
        {msgs.map((m, mi) => (
          <div key={mi} className={m.role === "you" ? "flex justify-end" : ""}>
            {m.role === "you" ? (
              <div className="max-w-[80%] rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm">{m.text}</div>
            ) : (
              <div className="max-w-[90%]">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1.5">
                  {m.by === "claude" ? <Sparkles className="size-3 text-amber-300" /> : <Brain className="size-3 text-primary" />}
                  {m.by === "claude" ? "Claude (workstation)" : m.by === "error" ? "couldn't answer" : "Batsy (local)"}
                </div>
                <div className={`text-sm whitespace-pre-wrap leading-relaxed ${m.by === "error" ? "text-rose-300" : ""}`}>{m.text}</div>
                {isAdmin && m.actions && m.actions.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {m.actions.map((a, ai) => {
                      const done = m.applied?.includes(ai);
                      return (
                        <button key={ai} disabled={done} onClick={() => apply(mi, ai, a)}
                                className={`w-full text-left text-xs rounded-md border px-3 py-2 flex items-center gap-2 ${done ? "border-emerald-500/30 text-emerald-300" : "border-border hover:border-primary/60"}`}>
                          {done ? <Check className="size-3.5" /> : <span className="text-primary">Apply</span>}{describe(a)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-xs text-muted-foreground"><Spinner className="!h-3.5 !w-3.5" />{claude ? "Claude is thinking (this can take a minute)…" : "Thinking…"}</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="mt-5 flex gap-2 items-center">
        <input className="pd-input flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about orders, the queue, failures, prices…" disabled={busy} />
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 cursor-pointer" title="Skip the local model">
          <input type="checkbox" checked={claude} onChange={(e) => setClaude(e.target.checked)} />Claude
        </label>
        <button className="pd-btn pd-btn-primary" disabled={busy || !text.trim()}><Send className="size-4" /></button>
      </form>
    </Panel>
  );
}
