"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, BatsyError, type Me } from "@/lib/batsy";

/** Live data from Batsy, refreshed every `every` ms (the printer and queue change by themselves). */
export function useShop<T>(path: string | null, every = 0) {
  return useQuery<T, BatsyError>({
    queryKey: ["shop", path],
    queryFn: () => api<T>(path as string),
    enabled: !!path,
    refetchInterval: every || false,
    refetchOnWindowFocus: true,
    retry: (n, e) => ![403, 404, 502].includes(e.status) && n < 2,
  });
}

/** Who Batsy thinks you are (by your Tailscale address): admin prints and reorders, staff quote and watch. */
export function useBatsyMe() {
  const q = useShop<Me>("me");
  return { me: q.data, isAdmin: q.data?.role === "admin", error: q.error, loading: q.isLoading };
}

/** POST to Batsy, then refresh everything shown (Batsy's answer is the truth), toasting what it said. */
export function useShopAction<B = Record<string, unknown>, R = unknown>(path: string, quiet = false) {
  const qc = useQueryClient();
  return useMutation<R, BatsyError, B>({
    mutationFn: (body: B) => api<R>(path, body ?? {}, 60000),
    onSuccess: (r) => {
      const say = r as { say?: string; ok?: boolean } | undefined;
      if (say?.say) (say.ok === false ? toast.error : toast.success)(say.say);
      qc.invalidateQueries({ queryKey: ["shop"] });
    },
    onError: (e) => { if (!quiet) toast.error(e.message); },
  });
}
