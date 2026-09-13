"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { OrderCard } from "@/components/orders/OrderCard";
import { useOrders } from "@/hooks/useOrders";
import type { OrderStatus } from "@/lib/types";
import { Package, Truck, Printer, Minimize2, Maximize2 } from "lucide-react";
import { DragDropContext, Droppable, DropResult } from "@hello-pangea/dnd";

export function QueuePage() {
  const { orders, loading, updateStatus, flashIds } = useOrders();
  const [allCollapsed, setAllCollapsed] = useState(false);

  const pendingQueue = orders.filter((o) => o.status === "pending");
  const printingQueue = orders.filter((o) => o.status === "printing");
  const deliveryQueue = orders.filter((o) => o.status === "ready_for_delivery");

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // Validate the target column
    const validStatuses = ["pending", "printing", "ready_for_delivery"];
    if (!validStatuses.includes(destination.droppableId)) return;

    // Trigger status update
    await updateStatus(draggableId, destination.droppableId as OrderStatus);
  };

  if (loading) {
    return (
      <AppShell>
        <PageHeader
          title="Print & Delivery Queue"
          subtitle="Drag orders between status columns or use the quick action buttons to manage workflow."
        />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <PageHeader
          title="Print & Delivery Queue"
          subtitle="Organize print runs, track active prints, log failures, and complete deliveries."
        />
        
        {/* Global Collapse Toggle */}
        <button
          type="button"
          onClick={() => setAllCollapsed(!allCollapsed)}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors self-start sm:self-auto shadow-xs"
        >
          {allCollapsed ? (
            <>
              <Maximize2 className="size-3.5 text-primary" />
              Expand All Cards
            </>
          ) : (
            <>
              <Minimize2 className="size-3.5 text-muted-foreground" />
              Compact View
            </>
          )}
        </button>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Column 1: Pending Queue */}
          <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 grid place-items-center">
                  <Package className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Pending Queue</h2>
                  <p className="text-[11px] text-muted-foreground">Ready to start</p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                {pendingQueue.length}
              </span>
            </div>

            <Droppable droppableId="pending">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`min-h-[450px] rounded-lg p-1 transition-colors duration-200 ${
                    snapshot.isDraggingOver 
                      ? "bg-amber-500/5 ring-2 ring-amber-500/30 ring-dashed" 
                      : ""
                  }`}
                >
                  {pendingQueue.length === 0 && !snapshot.isDraggingOver && (
                    <div className="flex flex-col items-center justify-center h-52 border border-dashed border-border rounded-lg text-muted-foreground bg-muted/20 p-4 text-center">
                      <Package className="h-8 w-8 mb-2 text-muted-foreground/40" />
                      <p className="text-xs font-medium text-foreground">No pending orders</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">New orders logged will appear here</p>
                    </div>
                  )}

                  {pendingQueue.map((order, index) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      index={index}
                      flash={flashIds.has(order.id)}
                      forceCollapsed={allCollapsed}
                    />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>

          {/* Column 2: Currently Printing */}
          <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 grid place-items-center relative">
                  <Printer className="size-4" />
                  {printingQueue.length > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-blue-500 animate-ping" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Currently Printing</h2>
                  <p className="text-[11px] text-muted-foreground">Active print jobs</p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400">
                {printingQueue.length}
              </span>
            </div>

            <Droppable droppableId="printing">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`min-h-[450px] rounded-lg p-1 transition-colors duration-200 ${
                    snapshot.isDraggingOver 
                      ? "bg-blue-500/5 ring-2 ring-blue-500/30 ring-dashed" 
                      : ""
                  }`}
                >
                  {printingQueue.length === 0 && !snapshot.isDraggingOver && (
                    <div className="flex flex-col items-center justify-center h-52 border border-dashed border-border rounded-lg text-muted-foreground bg-muted/20 p-4 text-center">
                      <Printer className="h-8 w-8 mb-2 text-muted-foreground/40" />
                      <p className="text-xs font-medium text-foreground">Printers are idle</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Drag an order here to start printing</p>
                    </div>
                  )}

                  {printingQueue.map((order, index) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      index={index}
                      flash={flashIds.has(order.id)}
                      forceCollapsed={allCollapsed}
                    />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>

          {/* Column 3: Ready for Delivery */}
          <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 grid place-items-center">
                  <Truck className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Ready for Delivery</h2>
                  <p className="text-[11px] text-muted-foreground">Print finished</p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400">
                {deliveryQueue.length}
              </span>
            </div>

            <Droppable droppableId="ready_for_delivery">
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`min-h-[450px] rounded-lg p-1 transition-colors duration-200 ${
                    snapshot.isDraggingOver 
                      ? "bg-purple-500/5 ring-2 ring-purple-500/30 ring-dashed" 
                      : ""
                  }`}
                >
                  {deliveryQueue.length === 0 && !snapshot.isDraggingOver && (
                    <div className="flex flex-col items-center justify-center h-52 border border-dashed border-border rounded-lg text-muted-foreground bg-muted/20 p-4 text-center">
                      <Truck className="h-8 w-8 mb-2 text-muted-foreground/40" />
                      <p className="text-xs font-medium text-foreground">No orders awaiting delivery</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Finished prints will move here</p>
                    </div>
                  )}

                  {deliveryQueue.map((order, index) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      index={index}
                      flash={flashIds.has(order.id)}
                      forceCollapsed={allCollapsed}
                    />
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </div>

        </div>
      </DragDropContext>
    </AppShell>
  );
}
