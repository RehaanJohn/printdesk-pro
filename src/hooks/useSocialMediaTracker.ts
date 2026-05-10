import { useState, useEffect } from "react";

export interface ScheduledPost {
    id: string;
    date: string; // YYYY-MM-DD format
    caption: string;
    description?: string;
    imageUrl?: string;
    status: "draft" | "scheduled" | "posted";
    createdAt: string;
}

export function useSocialMediaTracker() {
    const [posts, setPosts] = useState<ScheduledPost[]>([]);
    const [loading, setLoading] = useState(true);

    // Load posts from localStorage on mount
    useEffect(() => {
        const savedPosts = localStorage.getItem("socialMediaPosts");
        if (savedPosts) {
            setPosts(JSON.parse(savedPosts));
        }
        setLoading(false);
    }, []);

    // Save posts to localStorage whenever they change
    useEffect(() => {
        if (!loading) {
            localStorage.setItem("socialMediaPosts", JSON.stringify(posts));
        }
    }, [posts, loading]);

    const addPost = (post: Omit<ScheduledPost, "id" | "createdAt">) => {
        const newPost: ScheduledPost = {
            ...post,
            id: Date.now().toString(),
            createdAt: new Date().toISOString(),
        };
        setPosts((prev) => [...prev, newPost]);
        return newPost;
    };

    const updatePost = (id: string, updates: Partial<ScheduledPost>) => {
        setPosts((prev) =>
            prev.map((post) => (post.id === id ? { ...post, ...updates } : post))
        );
    };

    const deletePost = (id: string) => {
        setPosts((prev) => prev.filter((post) => post.id !== id));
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
        addPost,
        updatePost,
        deletePost,
        getPostsByDate,
        getAllPosts,
        getUpcomingPosts,
    };
}
