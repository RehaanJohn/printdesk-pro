"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { ThemeProvider } from "next-themes";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import { PwaProvider } from "@/components/layout/InstallDreamForge";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" enableSystem={false}>
        <PwaProvider>
          <AuthProvider>
            <AppShell><ErrorBoundary>{children}</ErrorBoundary></AppShell>
          </AuthProvider>
        </PwaProvider>
        <Toaster
          position="top-right"
          theme="dark"
          toastOptions={{
            style: {
              fontFamily: "var(--font-sans)",
              borderRadius: "2px",
              background: "var(--popover)",
              border: "1px solid var(--line)",
              color: "var(--foreground)",
              boxShadow: "0 18px 48px rgb(4 3 2 / 0.72)",
            },
          }}
        />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
