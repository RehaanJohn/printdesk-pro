"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  PlusSquare,
  BarChart3,
  Instagram,
  Banknote,
  Settings as SettingsIcon,
  Layers,
  Globe,
  Hexagon,
  LogOut,
  Cpu,
  Printer,
  Brain,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

const NAV = [
  { to: "/orders", label: "New Order", icon: PlusSquare },
  { to: "/queue", label: "Queue", icon: Layers },
  { to: "/slicer", label: "Virtual Slicer", icon: Cpu },
  { to: "/printer", label: "Printer", icon: Printer },
  { to: "/brain", label: "Ask Batsy", icon: Brain },
  { to: "/dashboard", label: "Revenue", icon: BarChart3 },
  { to: "/instagram", label: "Captions", icon: Instagram },
  { to: "/pricing", label: "Pricing", icon: Banknote },
  { to: "/cms", label: "Website CMS", icon: Globe },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { session, signOut } = useAuth();
  const userEmail = session?.user?.email || "operator@dreamforge.in";
  const userName = userEmail.split('@')[0].charAt(0).toUpperCase() + userEmail.split('@')[0].slice(1);

  return (
    <div className="min-h-screen flex">
      {/* Sidebar — desktop / tablet */}
      <aside className="hidden md:flex flex-col w-60 lg:w-64 shrink-0 bg-black/50 backdrop-blur-xl border-r border-white/5 text-sidebar-foreground sticky top-0 h-screen">
        <div className="px-5 py-5 flex items-center gap-2.5 border-b border-white/5">
          <div className="size-9 rounded-sm bg-primary/15 grid place-items-center text-primary">
            <Hexagon className="size-5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">DreamForge</div>
            <div className="text-[11px] text-sidebar-muted font-mono">CHENNAI · 3D OPS</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV.map((item) => {
            const active = (item.to as string) === "/" ? path === "/" : path.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                href={item.to}
                className={[
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                  active
                    ? "bg-white/5 text-white border-l-2 border-sidebar-active pl-[10px]"
                    : "text-sidebar-muted hover:text-white hover:bg-white/5",
                ].join(" ")}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-sidebar-muted">Operator</div>
            <div className="mt-1 text-sm text-white">{userName}</div>
            <div className="text-xs text-sidebar-muted">{userEmail}</div>
          </div>
          <button 
            onClick={() => signOut()}
            className="p-2 text-sidebar-muted hover:text-white hover:bg-white/10 rounded-md transition-colors"
            title="Sign Out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 md:pb-0">
        {/* mobile top bar */}
        <header className="md:hidden flex items-center gap-2 px-4 h-14 bg-black/50 backdrop-blur-xl border-b border-white/5 text-sidebar-foreground sticky top-0 z-10">
          <Hexagon className="size-5 text-primary" />
          <span className="text-sm font-semibold tracking-wider uppercase">DreamForge</span>
          <span className="ml-auto text-[11px] font-mono text-sidebar-muted">CHENNAI</span>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-10 py-6 lg:py-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-black/50 backdrop-blur-xl text-sidebar-foreground border-t border-white/10 flex overflow-x-auto z-20 [&>a]:min-w-[72px] [&>a]:flex-1">
        {NAV.map((item) => {
          const active = (item.to as string) === "/" ? path === "/" : path.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              href={item.to}
              className={[
                "flex flex-col items-center justify-center py-2.5 text-[11px] gap-1 transition-colors",
                active ? "text-primary" : "text-sidebar-muted",
              ].join(" ")}
            >
              <Icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
