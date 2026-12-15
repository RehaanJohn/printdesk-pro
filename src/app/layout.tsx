import type { Metadata } from "next";
import "../styles.css";
import { Providers } from "./providers";
import { GlobalBackground } from "@/components/ui/GlobalBackground";

export const metadata: Metadata = {
  title: "DreamForge — 3D Print Operations",
  description:
    "Industrial dashboard for managing 3D print orders, pricing, and Instagram content for a Chennai 3D printing studio.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#10151c" />
        <link rel="preload" href="/fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="bg-background text-foreground min-h-screen">
        <GlobalBackground />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

