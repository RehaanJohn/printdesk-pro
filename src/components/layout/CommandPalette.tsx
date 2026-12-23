"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Brain, CornerDownLeft, Globe, Package, Search, X, type LucideIcon } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useOrders } from "@/hooks/useOrders";
import { useProducts } from "@/hooks/useProducts";
import { useShop } from "@/hooks/useShop";
import type { ShopOrder } from "@/lib/batsy";
import { isSoftwareEnquiry } from "@/lib/websiteOrders.mjs";
import { NAV } from "./nav";
import { getRecentRecords } from "./recentRecords";

interface Command {
  href: string;
  label: string;
  detail: string;
  group: string;
  icon: LucideIcon;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { me } = useAuth();
  const { orders, loading } = useOrders();
  const { products, loading: productsLoading } = useProducts();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const needle = query.trim().toLowerCase();
  const { data: slicer, isFetching } = useShop<{ orders: ShopOrder[] }>(needle.length > 1 ? "orders" : null);
  const input = useRef<HTMLInputElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const recent = useMemo(() => me ? getRecentRecords(me.login) : [], [me]);

  const commands = useMemo(() => {
    const entries: Command[] = NAV.filter((item) => !needle || `${item.label} ${item.group}`.toLowerCase().includes(needle))
      .map((item) => ({ href: item.to, label: item.label, detail: `G ${item.key.toUpperCase()}`, group: "Modules", icon: item.icon }));
    if (!needle) {
      return [...recent.map((item) => ({ ...item, group: "Recent records", icon: Package })), ...entries];
    }
    const matchingOrders = needle.length < 2 ? [] : orders
      .filter((order) => order.status !== "cancelled" && `${order.customer_name} ${order.item_description} ${order.id}`.toLowerCase().includes(needle))
      .slice(0, 6).map((order): Command => ({
        href: `${isSoftwareEnquiry(order) ? "/software" : order.status === "delivered" ? "/dashboard" : "/queue"}?order=${encodeURIComponent(order.id)}`,
        label: order.item_description || order.customer_name,
        detail: order.customer_name,
        group: isSoftwareEnquiry(order) ? "Software enquiries" : "Order board",
        icon: Package,
      }));
    const matchingModels = (slicer?.orders ?? [])
      .filter((order) => `${order.code} ${order.title} ${order.customer?.name ?? ""}`.toLowerCase().includes(needle))
      .slice(0, 6).map((order): Command => ({
        href: `/slicer/${order.id}`, label: order.title, detail: order.code, group: "Slicer orders", icon: Package,
      }));
    const matchingProducts = needle.length < 2 ? [] : products
      .filter((product) => `${product.title} ${product.category}`.toLowerCase().includes(needle))
      .slice(0, 5).map((product): Command => ({
        href: `/cms?product=${encodeURIComponent(product.id)}`,
        label: product.title, detail: product.category, group: "Website products", icon: Globe,
      }));
    return [...matchingOrders, ...matchingModels, ...matchingProducts, ...entries, {
      href: `/brain?q=${encodeURIComponent(query.trim())}`,
      label: `Ask Batsy “${query.trim()}”`, detail: "", group: "Batsy", icon: Brain,
    }];
  }, [needle, orders, products, query, recent, slicer]);

  const active = Math.min(selected, Math.max(0, commands.length - 1));
  const isSearching = needle.length > 1 && (loading || isFetching || productsLoading);
  useEffect(() => {
    document.getElementById(`pd-command-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function pick(command?: Command) {
    if (!command) return;
    onClose();
    router.push(command.href);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(value) => { if (!value) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] pd-fade-in" />
        <Dialog.Content
          className="pd-command pd-pop-in"
          onOpenAutoFocus={(event) => { event.preventDefault(); previous.current = document.activeElement as HTMLElement; input.current?.focus(); }}
          onCloseAutoFocus={(event) => { event.preventDefault(); previous.current?.focus(); }}
        >
          <Dialog.Title className="sr-only">Search workspace</Dialog.Title>
          <Dialog.Description className="sr-only">Find modules, print orders and website products, or ask Batsy.</Dialog.Description>
          <div className="pd-command-input">
            <Search size={19} className="text-primary shrink-0" aria-hidden />
            <input
              ref={input}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setSelected(0); }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === "ArrowDown") { event.preventDefault(); setSelected(Math.min(commands.length - 1, active + 1)); }
                if (event.key === "ArrowUp") { event.preventDefault(); setSelected(Math.max(0, active - 1)); }
                if (event.key === "Enter") { event.preventDefault(); pick(commands[active]); }
              }}
              placeholder="Search orders, products and modules"
              aria-label="Search workspace"
              role="combobox"
              aria-expanded="true"
              aria-controls="pd-command-list"
              aria-activedescendant={commands[active] ? `pd-command-${active}` : undefined}
            />
            <Dialog.Close className="pd-icon-button" aria-label="Close search"><X size={17} /></Dialog.Close>
          </div>
          <div id="pd-command-list" role="listbox" aria-label="Results" className="pd-command-list">
            {commands.map((command, index) => {
              const Icon = command.icon;
              return (
                <div key={command.href} role="presentation">
                  {(index === 0 || commands[index - 1].group !== command.group) && <div className="pd-nav-label" aria-hidden>{command.group}</div>}
                  <div id={`pd-command-${index}`} role="option" aria-selected={index === active} aria-label={command.detail ? `${command.label}, ${command.detail}` : command.label}
                    onMouseMove={() => setSelected(index)} onClick={() => pick(command)} className="pd-command-option">
                    <Icon size={16} aria-hidden /><span className="truncate">{command.label}</span>
                    <span className="ml-auto font-mono text-[11px] text-muted-foreground truncate max-w-[32%]">{command.detail}</span>
                    {index === active && <CornerDownLeft size={14} aria-hidden />}
                  </div>
                </div>
              );
            })}
          </div>
          <footer className="pd-command-footer">
            <span role="status">{isSearching ? "Searching records…" : "↑ ↓ Navigate · Enter Open"}</span>
            <kbd className="pd-kbd">Esc</kbd>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
