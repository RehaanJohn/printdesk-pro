import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "../styles.css";
import { Providers } from "./providers";
import { GlobalBackground } from "@/components/ui/GlobalBackground";

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: "variable", display: "swap", variable: "--font-space-grotesk" });
const geist = Geist({ subsets: ["latin"], weight: "variable", display: "swap", variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], weight: "variable", display: "swap", variable: "--font-geist-mono" });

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
  themeColor: "#102029",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${spaceGrotesk.variable} ${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-screen">
        <GlobalBackground />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

