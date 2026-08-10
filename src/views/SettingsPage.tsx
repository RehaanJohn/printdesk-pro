"use client";

import { useEffect, useState } from "react";
import { Info, Monitor, Moon, Sun, Palette } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useTheme } from "next-themes";

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <AppShell>
      <PageHeader title="Settings" subtitle="Workspace preferences and appearance." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="pd-card p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Palette className="size-4 text-primary" />
              Appearance
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-sm">Theme preference</div>
                <div className="text-xs text-muted-foreground">
                  Choose how DreamForge looks to you.
                </div>
              </div>
              
              {mounted ? (
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setTheme("light")}
                    className={[
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all hover:bg-muted/50",
                      theme === "light" ? "border-primary bg-primary/5 text-primary" : "border-border/70 text-muted-foreground"
                    ].join(" ")}
                  >
                    <Sun className="size-5" />
                    <span className="text-xs font-medium">Light</span>
                  </button>
                  <button
                    onClick={() => setTheme("dark")}
                    className={[
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all hover:bg-muted/50",
                      theme === "dark" ? "border-primary bg-primary/5 text-primary" : "border-border/70 text-muted-foreground"
                    ].join(" ")}
                  >
                    <Moon className="size-5" />
                    <span className="text-xs font-medium">Dark</span>
                  </button>
                  <button
                    onClick={() => setTheme("system")}
                    className={[
                      "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 transition-all hover:bg-muted/50",
                      theme === "system" ? "border-primary bg-primary/5 text-primary" : "border-border/70 text-muted-foreground"
                    ].join(" ")}
                  >
                    <Monitor className="size-5" />
                    <span className="text-xs font-medium">System</span>
                  </button>
                </div>
              ) : (
                <div className="h-[88px] rounded-xl border border-border/70 bg-muted/20 animate-pulse" />
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="pd-card p-5">
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
              <Info className="size-4 text-primary" />
              About
            </div>
            <div className="text-sm text-muted-foreground leading-relaxed">
              <span className="text-foreground font-medium">DreamForge</span> — an industrial control
              panel for 3D printing studios. Built in Chennai for daily print-floor ops, pricing,
              and content.
            </div>
            <div className="mt-3 font-mono text-[11px] text-muted-foreground">
              v0.1.0 · pre-auth build
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
