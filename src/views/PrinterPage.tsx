"use client";

import { wsUrl } from "@/lib/workstation";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpToLine, Box, GripVertical, ListOrdered, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatsyGate, Empty, Loading, Panel, PanelTitle, Pill, PrinterCard, Stat } from "@/components/shop/ui";
import { useBatsyMe, useShop, useShopAction } from "@/hooks/useShop";
import { ago, grams, hrs, inr, type Job, type Overview, type Run } from "@/lib/batsy";

export function PrinterPage() {
  return (
    <AppShell>
      <PageHeader title="Printer" subtitle="Batsy's print queue: every confirmed part, sliced with its settings, in the order you choose. Only the admin prints." />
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

  return (
    <div className="space-y-5">
      {isAdmin && m && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Stat label="Queue" value={hrs(total)} sub={`${order.length} jobs, back to back`} />
          <Stat label="Printing cost · 30 d" value={inr(m.print_cost)} sub={`${grams(m.grams_used)} filament · ${hrs(m.print_hours)}`} />
          <Stat label="Lost to failures · 30 d" value={inr(m.failure_loss)} tone={m.failure_loss ? "text-rose-300" : ""}
                sub={`${m.failed_runs} of ${m.runs} runs · ${grams(m.grams_wasted)} wasted`} />
          <Stat label="Printer busy · 30 d" value={`${Math.round(m.utilisation * 100)}%`} sub={data.today} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="space-y-4">
          <PrinterCard printer={data.printer} running={data.running} admin={isAdmin} />
          {printing && <Panel><PanelTitle>On the bed</PanelTitle><JobLine j={printing} /></Panel>}
          {isAdmin && fails && fails.failures.length > 0 && <Failures runs={fails.failures} />}
          {isAdmin && data.spools && data.spools.length > 0 && (
            <Panel>
              <PanelTitle>Filament</PanelTitle>
              <div className="space-y-2.5">
                {data.spools.slice(0, 4).map((s) => (
                  <div key={s.id}>
                    <div className="flex justify-between text-xs"><span>{s.material} {s.color}{s.active ? " · loaded" : ""}</span><span className={`font-mono ${s.left_g < 150 ? "text-amber-300" : "text-muted-foreground"}`}>{Math.round(s.left_g)} g</span></div>
                    <div className="h-1 rounded-full bg-muted mt-1 overflow-hidden"><div className="h-full bg-primary" style={{ width: `${Math.max(0, (100 * s.left_g) / (s.weight_g || 1))}%` }} /></div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        <div className="lg:col-span-2">
          <Panel>
            <PanelTitle right={<span className="text-xs font-mono text-muted-foreground">{order.length} · {hrs(total)}</span>}>
              Up next{isAdmin ? " — drag to reorder" : ""}
            </PanelTitle>
            {order.length === 0 ? (
              <Empty icon={<ListOrdered className="size-8" />} title="The queue is empty" sub="Confirm a quote in the Virtual Slicer and its parts land here, sliced." />
            ) : (
              <DragDropContext onDragStart={() => setDragging(true)} onDragEnd={onDragEnd}>
                <Droppable droppableId="batsy-queue" isDropDisabled={!isAdmin}>
                  {(drop) => (
                    <ol ref={drop.innerRef} {...drop.droppableProps} className="space-y-2.5">
                      {order.map((j, i) => (
                        <Draggable key={j.id} draggableId={String(j.id)} index={i} isDragDisabled={!isAdmin}>
                          {(d, snap) => (
                            <li ref={d.innerRef} {...d.draggableProps}
                                className={`rounded-lg border p-3 flex gap-3 items-center bg-card ${snap.isDragging ? "border-primary shadow-lg" : j.status === "failed" ? "border-rose-500/30" : "border-border"}`}>
                              {isAdmin && <span {...d.dragHandleProps} className="text-muted-foreground cursor-grab"><GripVertical className="size-4" /></span>}
                              <span className="text-xs font-mono text-muted-foreground w-4 shrink-0">{i + 1}</span>
                              <div className="flex-1 min-w-0"><JobLine j={j} /></div>
                              {isAdmin && (
                                <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                                  {j.status === "failed" ? (
                                    <button className="pd-btn pd-btn-ghost text-xs" onClick={() => act.mutate({ action: "reprint", id: j.id })}><RotateCcw className="size-3.5" />Reprint</button>
                                  ) : (
                                    <button className="pd-btn pd-btn-primary text-xs" disabled={busy || j.status !== "ready" || act.isPending}
                                            title={busy ? "The printer is busy" : j.status !== "ready" ? (j.note || "Not sliced yet") : "Is the bed clear?"}
                                            onClick={() => confirm(`Print ${j.order_code} ${j.part} (${j.plate} on the plate, ${hrs(j.plate_hours)})?\n\nIs the bed clear?`) && act.mutate({ action: "print", id: j.id })}>
                                      <Play className="size-3.5" />Print
                                    </button>
                                  )}
                                  <div className="flex gap-1">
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
          </Panel>
        </div>
      </div>
    </div>
  );
}

function IconBtn({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="size-8 rounded-md border border-border text-muted-foreground hover:text-foreground grid place-items-center">{children}</button>;
}

function JobLine({ j }: { j: Job }) {
  const { isAdmin } = useBatsyMe();
  const set = useShopAction("queue");
  const o = j.options || {};
  return (
    <div className="flex gap-3 items-center">
      {j.has_preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={wsUrl(`/api/batsy/part/preview?id=${j.part_id}`)} alt="" className="size-12 rounded-md object-cover bg-black shrink-0" />
      ) : <div className="size-12 rounded-md bg-muted grid place-items-center shrink-0"><Box className="size-4 text-muted-foreground" /></div>}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/slicer/${j.order_id}`} className="text-sm hover:underline truncate">{j.part}</Link>
          <Pill status={j.status} />
          {j.due && <span className="text-[11px] text-amber-300">due {j.due}</span>}
        </div>
        <div className="text-xs text-muted-foreground truncate mt-0.5">{j.order_code} · {j.customer || j.order_title} · {o.material || "PLA"}{o.color ? ` ${o.color}` : ""}{o.layer_height ? ` · ${o.layer_height} mm` : ""}{o.infill != null ? ` · ${o.infill}%` : ""}</div>
        <div className="text-[11px] text-muted-foreground mt-1 font-mono flex flex-wrap gap-x-3">
          <span>{j.done_copies}/{j.copies} done</span>
          <span>
            {isAdmin && j.status !== "printing" ? (
              <select className="bg-transparent" value={j.per_plate} onChange={(e) => set.mutate({ action: "set", id: j.id, per_plate: Number(e.target.value) })}>
                {Array.from({ length: Math.min(j.copies, 12) }, (_, k) => k + 1).map((n) => <option key={n} value={n} className="bg-card">{n}</option>)}
              </select>
            ) : j.per_plate}/plate
          </span>
          <span>{hrs(j.plate_hours)}/plate</span>
          <span>{grams(j.plate_grams)}</span>
          <span>{hrs(j.left_hours)} left{j.starts_in_h ? ` · starts in ~${hrs(j.starts_in_h)}` : ""}</span>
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
      <PanelTitle>Stopped &amp; failed</PanelTitle>
      <ul className="space-y-3">
        {runs.map((r) => (
          <li key={r.id} className="text-sm">
            <div className="flex justify-between gap-2"><span className="truncate">{r.code} {r.part}</span><span className="font-mono text-rose-300">−{inr(r.loss)}</span></div>
            <div className="text-xs text-muted-foreground">{r.outcome} at {Math.round(r.progress || 0)}% · {grams(r.grams)} · {hrs(r.hours)} · {ago(r.started)}</div>
            <input className="pd-input mt-1.5 !py-1.5 text-xs" defaultValue={r.reason || ""} placeholder="Why did it fail?"
                   onBlur={(e) => e.target.value !== (r.reason || "") && set.mutate({ id: r.id, reason: e.target.value })} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
