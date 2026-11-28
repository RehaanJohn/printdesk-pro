"use client";

import { createContext, useContext } from "react";
import { useBatsyMe } from "@/hooks/useShop";
import { BatsyGate } from "@/components/shop/ui";
import type { Me } from "@/lib/batsy";

// No passwords: Batsy knows who you are from your Tailscale address (server.mjs passes the real socket IP,
// Batsy runs `tailscale whois` on it). Recognised staff/admin get in; anyone else sees why not.

interface AuthContextType {
  me: Me | null;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({ me: null, isAdmin: false });

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <BatsyGate fullScreen>
      <Known>{children}</Known>
    </BatsyGate>
  );
}

function Known({ children }: { children: React.ReactNode }) {
  const { me, isAdmin } = useBatsyMe();
  return <AuthContext.Provider value={{ me: me ?? null, isAdmin }}>{children}</AuthContext.Provider>;
}
