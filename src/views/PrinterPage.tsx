"use client";

import { wsUrl } from "@/lib/workstation";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpToLine, Box, GripVertical, ListOrdered, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatsyGate, Empty, Loading, Panel, PanelTitle, Pill, PrinterCard } from "@/components/shop/ui";
import { useBatsyMe, useShop, useShopAction } from "@/hooks/useShop";
import { ago, grams, hrs, inr, type Job, type Overview, type Run } from "@/lib/batsy";

export function PrinterPage() {
  return (
    <AppShell>
      <PageHeader title="Printer" subtitle="The printer live, and every confirmed part already sliced, in the order you choose. Only the admin prints." />
      <BatsyGate><PrinterView /></BatsyGate>
    </AppShell>
  );
}

function PrinterView() {
  const { isAdmin } = useBatsyMe();
  const { data, isLoading } = useShop<Overview>("overview", 3000);
  const { data: fails } = useShop<{ failures: Run[] }>(isAdmin ? "failures?limit=8" : null, 15000);
  const act = useShopAction("queue");
  const [order, setOrder] = useState<Job[]>([]);
  const [dragging, setDragging] = useState(false);

  useEffect(() => { if (data && !dragging) setOrder(data.queue.filter((j) => j.status !== "printing")); }, [data, dragging]);
  if (isLoading || !data) return <Loading />;

  const printing = data.queue.find((j) => j.status === "printing");
  const busy = !!(data.printer?.printing || data.printer?.paused || data.running);
  const total = order.reduce((t, j) => t + j.left_hours, 0);
  const m = data.month;

  const onDragEnd = (r: DropResult) => {
    setDragging(false);
    if (!r.destination || r.destination.index === r.source.index) return;
    const n = [...order];
    const [x] = n.splice(r.source.index, 1);
    n.splice(r.destination.index, 0, x);
    setOrder(n);
    act.mutate({ action: "reorder", ids: n.map((j) => j.id) });
  };

  const top = order.find((j) => j.status === "ready");
  const printTop = (j: Job) => confirm(`Print ${j.order_code} ${j.part} (${j.plate} on the plate, ${hrs(j.plate_hours)})?\n\nIs the bed clear?`) && act.mutate({ action: "print", id: j.id });

  return (
    <div className="space-y-4">
      <PrinterCard
        printer={data.printer}
        running={data.running}
        admin={isAdmin}
        next={
          isAdmin && top && !busy && data.printer?.connected ? (
            <button className="pd-btn pd-btn-primary h-10 px-4" disabled={act.isPending} onClick={() => printTop(top)}>
              <Play /> Print next: {top.part}
              <span className="font-mono text-primary-foreground/70 font-normal">{hrs(top.plate_hours)}</span>
            </button>
          ) : null
        }
      />

      {isAdmin && m && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-lg overflow-hidden border border-border bg-border">
          <Cell label="Queued" value={hrs(total)} sub={`${order.length} jobs back to back`} />
          <Cell label="Print cost · 30 d" value={inr(m.print_cost)} sub={`${grams(m.grams_used)} · ${hrs(m.print_hours)}`} />
          <Cell label="Lost · 30 d" value={inr(m.failure_loss)} tone={m.failure_loss ? "text-rose-300" : ""} sub={`${m.failed_runs} of ${m.runs} runs · ${grams(m.grams_wasted)}`} />
          <Cell label="Busy · 30 d" value={`${Math.round(m.utilisation * 100)}%`} sub={data.today} />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] gap-4 items-start">
        <section className="pd-card overflow-hidden" aria-label="Print queue">
          <header className="flex items-center gap-2.5 px-4 sm:px-5 h-12 border-b border-border">
            <ListOrdered className="size-4 text-amber-300" />
            <h2 className="text-sm font-semibold">Up next</h2>
            {isAdmin && order.length > 1 && <span className="hidden sm:inline text-xs text-muted-foreground">drag to reorder</span>}
            <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">{order.length} · {hrs(total)}</span>
          </header>
          {printing && (
            <div className="px-4 sm:px-5 py-3 border-b border-border bg-emerald-500/[0.04]">
              <div className="pd-eyebrow text-emerald-300 mb-2">On the bed</div>
              <JobLine j={printing} />
            </div>
          )}
          {order.length === 0 ? (
            <div className="p-4 sm:p-5"><Empty icon={<ListOrdered className="size-7" />} title="The queue is empty" sub="Confirm a quote in the Slicer and its parts land here, already sliced." /></div>
          ) : (
            <DragDropContext onDragStart={() => setDragging(true)} onDragEnd={onDragEnd}>
              <Droppable droppableId="batsy-queue" isDropDisabled={!isAdmin}>
                {(drop) => (
                  <ol ref={drop.innerRef} {...drop.droppableProps} className="divide-y divide-border">
                    {order.map((j, i) => (
                      <Draggable key={j.id} draggableId={String(j.id)} index={i} isDragDisabled={!isAdmin}>
                        {(d, snap) => (
                          <li
                            ref={d.innerRef}
                            {...d.draggableProps}
                            className={`group flex gap-3 items-center px-3 sm:px-4 py-3 bg-card transition-colors hover:bg-raised ${snap.isDragging ? "ring-1 ring-primary bg-raised shadow-[0_16px_40px_-8px_rgba(0,0,0,0.8)]" : ""} ${j.status === "failed" ? "border-l-2 border-l-rose-500" : ""}`}
                          >
                            {isAdmin && (
                              <span {...d.dragHandleProps} className="text-gray-600 group-hover:text-muted-foreground cursor-grab active:cursor-grabbing" aria-label={`Move ${j.part}`}>
                                <GripVertical className="size-4" />
                              </span>
                            )}
                            <span className="text-xs font-mono text-gray-500 w-4 shrink-0 tabular-nums">{i + 1}</span>
                            <div className="flex-1 min-w-0"><JobLine j={j} /></div>
                            {isAdmin && (
                              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 shrink-0">
                                {j.status === "failed" ? (
                                  <button className="pd-btn pd-btn-ghost h-8 text-xs" onClick={() => act.mutate({ action: "reprint", id: j.id })}><RotateCcw />Reprint</button>
                                ) : (
                                  <button
                                    className="pd-btn pd-btn-primary h-8 text-xs"
                                    disabled={busy || j.status !== "ready" || act.isPending}
                                    title={busy ? "The printer is busy" : j.status !== "ready" ? (j.note || "Not sliced yet") : "Is the bed clear?"}
                                    onClick={() => printTop(j)}
                                  >
                                    <Play />Print
                                  </button>
                                )}
                                <div className="flex gap-1 sm:opacity-60 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                                  <IconBtn title="To the top" onClick={() => act.mutate({ action: "move", id: j.id, where: "top" })}><ArrowUpToLine className="size-3.5" /></IconBtn>
                                  <IconBtn title="To the bottom" onClick={() => act.mutate({ action: "move", id: j.id, where: "bottom" })}><ArrowDownToLine className="size-3.5" /></IconBtn>
                                  <IconBtn title="Take it out of the queue" onClick={() => confirm(`Remove ${j.part} from the queue?`) && act.mutate({ action: "cancel", id: j.id })}><X className="size-3.5" /></IconBtn>
                                </div>
                              </div>
                            )}
                          </li>
                        )}
                      </Draggable>
                    ))}
                    {drop.placeholder}
                  </ol>
                )}
              </Droppable>
            </DragDropContext>
          )}
        </section>

        <div className="space-y-4">
          {isAdmin && data.spools && data.spools.length > 0 && (
            <Panel>
              <PanelTitle>Filament</PanelTitle>
              <div className="space-y-3">
                {data.spools.slice(0, 4).map((s) => {
                  const low = s.left_g < 150;
                  return (
                    <div key={s.id}>
                      <div className="flex justify-between text-xs">
                        <span className="flex items-center gap-1.5">
                          {s.active ? <span className="size-1.5 rounded-full bg-emerald-400" title="Loaded" /> : null}
                          {s.material} {s.color}
                        </span>
                        <span className={`font-mono tabular-nums ${low ? "text-amber-300" : "text-muted-foreground"}`}>{Math.round(s.left_g)} g</span>
                      </div>
                      <div className="h-1 rounded-full bg-gray-800 mt-1.5 overflow-hidden">
                        <div className={`h-full ${low ? "bg-amber-500" : "bg-gray-400"}`} style={{ width: `${Math.max(0, (100 * s.left_g) / (s.weight_g || 1))}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}
          {isAdmin && fails && fails.failures.length > 0 && <Failures runs={fails.failures} />}
          {data.events?.length > 0 && (
            <Panel>
              <PanelTitle>Activity</PanelTitle>
              <ol className="space-y-2.5">
                {data.events.slice(0, 8).map((e) => (
                  <li key={e.id} className="flex gap-2.5 text-xs">
                    <span className="mt-1.5 size-1.5 rounded-full bg-line shrink-0" aria-hidden />
                    <div className="min-w-0">
                      <div className="text-foreground/90 leading-snug">{e.text}</div>
                      <div className="text-gray-500 mt-0.5">{e.who} · {ago(e.t)}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function Cell({ label, value, sub, tone = "" }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <div className="pd-eyebrow">{label}</div>
      <div className={`mt-1 text-xl font-semibold font-mono tabular-nums tracking-tight ${tone || "text-foreground"}`}>{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{sub}</div>}
    </div>
  );
}

function IconBtn({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} aria-label={p.title} className="size-8 rounded-md border border-line bg-raised text-muted-foreground hover:text-foreground hover:border-gray-500 grid place-items-center transition-colors">
      {children}
    </button>
  );
}

function JobLine({ j }: { j: Job }) {
  const { isAdmin } = useBatsyMe();
  const set = useShopAction("queue");
  const o = j.options || {};
  return (
    <div className="flex gap-3 items-center">
      {j.has_preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={wsUrl(`/api/batsy/part/preview?id=${j.part_id}`)} alt="" className="size-11 rounded-md object-cover bg-background border border-border shrink-0" />
      ) : (
        <div className="size-11 rounded-md bg-background border border-border grid place-items-center shrink-0"><Box className="size-4 text-gray-500" /></div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <Link href={`/slicer/${j.order_id}`} className="text-sm font-medium hover:text-primary truncate">{j.part}</Link>
          <Pill status={j.status} />
          {j.due && <span className="text-[11px] text-amber-300 whitespace-nowrap">due {j.due}</span>}
        </div>
        <div className="text-xs text-muted-foreground truncate mt-0.5">
          <span className="font-mono">{j.order_code}</span> · {j.customer || j.order_title} · {o.material || "PLA"}{o.color ? ` ${o.color}` : ""}{o.layer_height ? ` · ${o.layer_height} mm` : ""}{o.infill != null ? ` · ${o.infill}%` : ""}
        </div>
        <div className="text-[11px] text-gray-500 mt-1 font-mono tabular-nums flex flex-wrap gap-x-3">
          <span><span className="text-foreground/80">{j.done_copies}/{j.copies}</span> done</span>
          <span>
            {isAdmin && j.status !== "printing" ? (
              <select aria-label="Copies per plate" className="bg-transparent text-foreground/80 hover:text-primary cursor-pointer" value={j.per_plate} onChange={(e) => set.mutate({ action: "set", id: j.id, per_plate: Number(e.target.value) })}>
                {Array.from({ length: Math.min(j.copies, 12) }, (_, k) => k + 1).map((n) => <option key={n} value={n} className="bg-card">{n}</option>)}
              </select>
            ) : j.per_plate}/plate
          </span>
          <span>{hrs(j.plate_hours)}/plate</span>
          <span>{grams(j.plate_grams)}</span>
          <span>{hrs(j.left_hours)} left{j.starts_in_h ? ` · starts ~${hrs(j.starts_in_h)}` : ""}</span>
        </div>
        {j.note && <div className="text-[11px] text-amber-300 mt-1">{j.note}</div>}
      </div>
    </div>
  );
}

function Failures({ runs }: { runs: Run[] }) {
  const set = useShopAction("run", true);
  return (
    <Panel>
      <PanelTitle right={<span className="font-mono text-xs text-rose-300 tabular-nums">−{inr(runs.reduce((t, r) => t + (r.loss || 0), 0))}</span>}>Stopped &amp; failed</PanelTitle>
      <ul className="space-y-3.5">
        {runs.map((r) => (
          <li key={r.id} className="text-sm">
            <div className="flex justify-between gap-2"><span className="truncate"><span className="font-mono text-xs text-muted-foreground">{r.code}</span> {r.part}</span><span className="font-mono text-xs text-rose-300 tabular-nums">−{inr(r.loss)}</span></div>
            <div className="text-[11px] text-gray-500 mt-0.5 font-mono">{r.outcome} at {Math.round(r.progress || 0)}% · {grams(r.grams)} · {hrs(r.hours)} · {ago(r.started)}</div>
            <label className="sr-only" htmlFor={`why-${r.id}`}>Why it failed</label>
            <input id={`why-${r.id}`} className="pd-input mt-1.5 !h-8 text-xs" defaultValue={r.reason || ""} placeholder="Why did it fail?"
                   onBlur={(e) => e.target.value !== (r.reason || "") && set.mutate({ id: r.id, reason: e.target.value })} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
