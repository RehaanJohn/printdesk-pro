import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";

export type Feedback = Database["public"]["Tables"]["website_feedback"]["Row"];

const KEY = ["website_feedback"];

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
    },
    onSuccess: (_, { published }) => { toast.success(published ? "Published. It appears on the website within a few minutes." : "Hidden. It leaves the website within a few minutes."); },
    onError: failed,
    onSettled: settled,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("website_feedback").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success("Feedback deleted"); },
    onError: failed,
    onSettled: settled,
  });

  return {
    feedback: data ?? [], loading: isLoading, failed: isError && !data, retry: refetch,
    publish: publish.mutate, remove: remove.mutate,
    busyId: publish.isPending ? publish.variables.id : remove.isPending ? remove.variables : null,
  };
}
