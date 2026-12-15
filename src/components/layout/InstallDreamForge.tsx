"use client";

import { Download } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

const InstallContext = createContext<{
  prompt: InstallPrompt | null;
  installed: boolean;
  ready: boolean;
  ios: boolean;
  clearPrompt: () => void;
}>({ prompt: null, installed: false, ready: false, ios: false, clearPrompt: () => {} });

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ready, setReady] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    const browser = navigator as Navigator & { standalone?: boolean };
    const updateMode = () => setInstalled(mode.matches || browser.standalone === true);
    const offerInstall = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const finishInstall = () => {
      setInstalled(true);
      setPrompt(null);
    };
    setIos(/iPad|iPhone|iPod/.test(browser.userAgent) || (browser.platform === "MacIntel" && browser.maxTouchPoints > 1));
    updateMode();
    setReady(true);

    mode.addEventListener("change", updateMode);
    window.addEventListener("beforeinstallprompt", offerInstall);
    window.addEventListener("appinstalled", finishInstall);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/df-sw.js").catch(() => {});
    }
    return () => {
      mode.removeEventListener("change", updateMode);
      window.removeEventListener("beforeinstallprompt", offerInstall);
      window.removeEventListener("appinstalled", finishInstall);
    };
  }, []);

  return (
    <InstallContext.Provider value={{ prompt, installed, ready, ios, clearPrompt: () => setPrompt(null) }}>
      {children}
    </InstallContext.Provider>
  );
}

export function InstallDreamForge() {
  const { prompt, installed, ready, ios, clearPrompt } = useContext(InstallContext);
  const [prompting, setPrompting] = useState(false);
  if (!ready || installed) return null;

  if (prompt) {
    return (
      <button type="button" className="pd-install" disabled={prompting} onClick={async () => {
        setPrompting(true);
        try { await prompt.prompt(); } catch { /* the manual instructions are available below */ }
        finally { clearPrompt(); setPrompting(false); }
      }}>
        <Download size={17} aria-hidden /> Install DreamForge
      </button>
    );
  }

  return (
    <details className="pd-install-guide">
      <summary className="pd-install"><Download size={17} aria-hidden /> Install DreamForge</summary>
      <p>
        {ios ? "Open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add."
          : "Open your browser’s menu and choose Install app or Add to Home screen."}
      </p>
    </details>
  );
}
