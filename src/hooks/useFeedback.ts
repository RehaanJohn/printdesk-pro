import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";

export type Feedback = Database["public"]["Tables"]["website_feedback"]["Row"];

const KEY = ["website_feedback"];

/** Asks the website to re-read its customer cards now. If it can't be reached, the site catches up by itself. */
async function refreshWebsite() {
  try {
    const r = await fetch("https://www.dreamforge.tech/api/feedback/refresh", { method: "POST", signal: AbortSignal.timeout(8000) });
    return r.ok;
  } catch {
    return false;
  }
}
const when = (now: boolean) => (now ? "Reload the website to see it." : "The website may take five minutes or more to catch up.");

/** Customer feedback from the website's /feedback page, newest first. Checked every minute and when you return to the tab. */
export function useFeedback() {
  const cache = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: KEY,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("website_feedback").select("*").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const settled = () => cache.invalidateQueries({ queryKey: KEY });
  const failed = (error: Error) => { toast.error(error.message); };

  const publish = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) => {
      const { data, error } = await supabase.from("website_feedback").update({ published }).eq("id", id).select("id");
      if (error) throw new Error(error.message);
      if (!data.length) throw new Error("That feedback no longer exists.");
      return refreshWebsite();
    },
    onSuccess: (now, { published }) => { toast.success(`${published ? "Published" : "Hidden"}. ${when(now)}`); },
    onError: failed,
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("website_feedback").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return refreshWebsite();
    },
    onSuccess: (now) => { toast.success(`Feedback deleted. ${when(now)}`); },
    onError: failed,
    onSettled: settled,
  });

  return {
    feedback: data ?? [], loading: isLoading, failed: isError && !data, retry: refetch,
    publish: publish.mutate, remove: remove.mutate,
    busyId: publish.isPending ? publish.variables.id : remove.isPending ? remove.variables : null,
  };
}
