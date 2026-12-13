import type { Metadata } from "next";
import "../styles.css";
import { Providers } from "./providers";
import { GlobalBackground } from "@/components/ui/GlobalBackground";

export const metadata: Metadata = {
  title: "DreamForge — 3D Print Operations",
  description:
    "Industrial dashboard for managing 3D print orders, pricing, and Instagram content for a Chennai 3D printing studio.",
  icons: { icon: "/brand/icon.png", apple: "/brand/icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#07080a" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body className="bg-background text-foreground min-h-screen">
        <GlobalBackground />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

