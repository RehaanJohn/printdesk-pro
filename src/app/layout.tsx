import type { Metadata, Viewport } from "next";
import "../styles.css";
import { Providers } from "./providers";
import { GlobalBackground } from "@/components/ui/GlobalBackground";

export const metadata: Metadata = {
  title: "DreamForge — 3D Print Operations",
  description:
    "Industrial dashboard for managing 3D print orders, pricing, and Instagram content for a Chennai 3D printing studio.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/pwa/icon-192.png", apple: "/pwa/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "DreamForge", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#20262d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="bg-background text-foreground min-h-screen">
        <GlobalBackground />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

