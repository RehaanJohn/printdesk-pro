"use client";

import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Hexagon, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please enter email and password");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      toast.error(error.message);
      setLoading(false);
    } else {
      toast.success("Login successful");
      // AuthProvider will handle the redirect
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#0a0a0a]">
      {/* Cool subtle background effect */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-sm relative z-10 px-4">
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 text-primary">
              <Hexagon className="size-6" />
            </div>
            <h1 className="text-xl font-semibold text-white tracking-tight">DreamForge ERP</h1>
            <p className="text-sm text-neutral-400 mt-1">Sign in to manage print operations</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-300 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="rehaan@dreamforge.in"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-300 uppercase tracking-wider">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-white font-medium rounded-lg px-4 py-2.5 text-sm mt-4 transition-colors flex items-center justify-center disabled:opacity-50"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : "Sign In"}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-neutral-500">
            Authorized personnel only (Vineet, Karan, Rehaan)
          </div>
        </div>
      </div>
    </div>
  );
}
