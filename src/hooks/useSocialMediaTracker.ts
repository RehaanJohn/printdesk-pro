import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

// "approved", "published", "failed", "cancelled" are set by Batsy's Instagram publisher (batsy/shop/social.py).
export type ScheduledPostStatus = "draft" | "scheduled" | "posted" | "approved" | "published" | "failed" | "cancelled";

export interface ScheduledPost {
  id: string;
  date: string; // YYYY-MM-DD format
  caption: string;
  description?: string;
  imageUrl?: string;
  linkedModels?: { id: string; title: string; url: string; platform: string; creator?: string }[];
  status: ScheduledPostStatus;
  createdAt: string;
  // Instagram publishing (read-only here: Batsy approves, schedules and publishes)
  publishState?: string;
  permalink?: string | null;
  lastError?: string | null;
  scheduledAt?: string | null;
}

export function useSocialMediaTracker() {
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from("social_posts")
        .select("*")
        .order("date", { ascending: true });
        
      if (!error && data) {
        const formatted = data.map((d: any) => ({
          id: d.id,
          date: d.date,
          caption: d.caption,
          description: d.description,
          imageUrl: d.image_url,
          linkedModels: d.linked_models,
          status: d.status,
          createdAt: d.created_at,
          publishState: d.publish_state || "",
          permalink: d.ig_permalink ?? null,
          lastError: d.last_error ?? null,
          scheduledAt: d.scheduled_at ?? null,
        }));
        setPosts(formatted);
      } else if (error) {
        console.error("Failed to load posts:", error);
        setLoadError(error.message || "The workstation could not be reached.");
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "The workstation could not be reached.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchPosts(); }, [fetchPosts]);

  const addPost = async (post: Omit<ScheduledPost, "id" | "createdAt">) => {
    // Generate a temporary ID for optimistic UI
    const tempId = `temp-${Date.now()}`;
    const newPost: ScheduledPost = {
      ...post,
      id: tempId,
      createdAt: new Date().toISOString(),
    };
    setPosts((prev) => [...prev, newPost]);
    
    // Save to DB (use generated Database types so returned `data` is typed)
    const { data, error } = await supabase
      .from("social_posts")
      .insert({
        date: post.date,
        caption: post.caption,
        description: post.description,
        image_url: post.imageUrl,
        linked_models: (post.linkedModels as Json[]) || [],
        status: post.status,
      })
      .select()
      .single();
    
    if (data && !error) {
       // update with real ID
       setPosts((prev) => prev.map(p => p.id === tempId ? {
          ...p,
          id: data.id,
          createdAt: data.created_at
       } : p));
    } else {
      console.error("Failed to save post:", error);
      // rollback UI on failure
      setPosts((prev) => prev.filter(p => p.id !== tempId));
    }
    return newPost;
  };

  const updatePost = async (id: string, updates: Partial<ScheduledPost>) => {
    // Optimistic UI update
    setPosts((prev) => prev.map((post) => (post.id === id ? { ...post, ...updates } : post)));
    
    if (id.startsWith("temp-")) return;

    // Save to DB
    const dbUpdates: any = {};
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.caption !== undefined) dbUpdates.caption = updates.caption;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.imageUrl !== undefined) dbUpdates.image_url = updates.imageUrl;
    if (updates.linkedModels !== undefined) dbUpdates.linked_models = updates.linkedModels;
    if (updates.status !== undefined) dbUpdates.status = updates.status;

    await supabase.from("social_posts").update(dbUpdates).eq("id", id);
  };

  const deletePost = async (id: string) => {
    // Optimistic UI update
    setPosts((prev) => prev.filter((post) => post.id !== id));
    
    if (id.startsWith("temp-")) return;

    // Delete from DB
    await supabase.from("social_posts").delete().eq("id", id);
  };

  const getPostsByDate = (date: string) => {
    return posts.filter((post) => post.date === date);
  };

  const getAllPosts = (sortBy: "date" | "status" = "date") => {
    const sorted = [...posts];
    if (sortBy === "date") {
      sorted.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    return sorted;
  };

  const getUpcomingPosts = (days: number = 7) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const futureDate = new Date(today);
    futureDate.setDate(futureDate.getDate() + days);

    return posts.filter((post) => {
      const postDate = new Date(post.date);
      return postDate >= today && postDate <= futureDate && post.status !== "posted";
    });
  };

  return {
    posts,
    loading,
    loadError,
    reload: fetchPosts,
    addPost,
    updatePost,
    deletePost,
    getPostsByDate,
    getAllPosts,
    getUpcomingPosts,
  };
}
