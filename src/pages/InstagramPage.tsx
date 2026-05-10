import { useState, useMemo } from "react";
import { Plus, Trash2, Edit2, Calendar, CheckCircle2, Clock } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useSocialMediaTracker, ScheduledPost } from "@/hooks/useSocialMediaTracker";
import { toast } from "sonner";

const STATUSES = [
  { id: "draft", label: "Draft", color: "bg-gray-100 text-gray-800" },
  { id: "scheduled", label: "Scheduled", color: "bg-blue-100 text-blue-800" },
  { id: "posted", label: "Posted", color: "bg-green-100 text-green-800" },
];

export function InstagramPage() {
  const { posts, addPost, updatePost, deletePost, getPostsByDate, getUpcomingPosts } =
    useSocialMediaTracker();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "scheduled" | "posted">("draft");

  const postsForSelectedDate = useMemo(() => getPostsByDate(selectedDate), [
    selectedDate,
    posts,
  ]);
  const upcomingPosts = useMemo(() => getUpcomingPosts(30), [posts]);

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) {
      toast.error("Caption is required");
      return;
    }

    if (editingId) {
      updatePost(editingId, { caption, description, status });
      toast.success("Post updated");
      setEditingId(null);
    } else {
      addPost({
        date: selectedDate,
        caption,
        description,
        status,
      });
      toast.success("Post added to schedule");
    }

    setCaption("");
    setDescription("");
    setStatus("draft");
  };

  const handleEditPost = (post: ScheduledPost) => {
    setEditingId(post.id);
    setCaption(post.caption);
    setDescription(post.description || "");
    setStatus(post.status);
  };

  const handleDeletePost = (id: string) => {
    deletePost(id);
    toast.success("Post deleted");
    if (editingId === id) {
      setEditingId(null);
      setCaption("");
      setDescription("");
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setCaption("");
    setDescription("");
    setStatus("draft");
  };

  return (
    <AppShell>
      <PageHeader
        title="Social Media Tracker"
        subtitle="Plan and schedule your Instagram posts"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Post Creator Form */}
        <div className="lg:col-span-1">
          <form onSubmit={handleAddPost} className="pd-card p-5 space-y-4">
            <div>
              <label className="pd-label">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pd-input"
              />
            </div>

            <div>
              <label className="pd-label">Caption *</label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write your post caption..."
                className="pd-input min-h-24 resize-y"
              />
            </div>

            <div>
              <label className="pd-label">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Additional notes or hashtags..."
                className="pd-input min-h-20 resize-y"
              />
            </div>

            <div>
              <label className="pd-label">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="pd-input">
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button type="submit" className="pd-btn pd-btn-primary flex-1">
                <Plus className="size-4" />
                {editingId ? "Update" : "Add"} Post
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="pd-btn flex-1"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Posts for Selected Date */}
        <div className="lg:col-span-1">
          <div className="pd-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Calendar className="size-4 text-primary" />
              Posts for {selectedDate}
            </h3>
            <div className="space-y-3">
              {postsForSelectedDate.length > 0 ? (
                postsForSelectedDate.map((post) => {
                  const statusInfo = STATUSES.find((s) => s.id === post.status);
                  return (
                    <div
                      key={post.id}
                      className="p-3 bg-muted rounded-lg border space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-xs px-2 py-1 rounded ${statusInfo?.color}`}>
                          {statusInfo?.label}
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditPost(post)}
                            className="p-1.5 hover:bg-background rounded text-muted-foreground hover:text-foreground"
                          >
                            <Edit2 className="size-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="p-1.5 hover:bg-background rounded text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm line-clamp-3">{post.caption}</p>
                      {post.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {post.description}
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-muted-foreground text-center py-6">
                  No posts scheduled for this date
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Posts */}
        <div className="lg:col-span-1">
          <div className="pd-card p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Clock className="size-4 text-primary" />
              Upcoming Posts (30 days)
            </h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {upcomingPosts.length > 0 ? (
                upcomingPosts.map((post) => {
                  const statusInfo = STATUSES.find((s) => s.id === post.status);
                  const postDate = new Date(post.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    weekday: "short",
                  });
                  return (
                    <div key={post.id} className="p-3 bg-muted rounded-lg border space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-primary">
                            {postDate}
                          </div>
                          <span className={`inline-block text-xs px-2 py-1 rounded mt-1 ${statusInfo?.color}`}>
                            {statusInfo?.label}
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setSelectedDate(post.date);
                              handleEditPost(post);
                            }}
                            className="p-1.5 hover:bg-background rounded text-muted-foreground hover:text-foreground"
                          >
                            <Edit2 className="size-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="p-1.5 hover:bg-background rounded text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm line-clamp-2">{post.caption}</p>
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-muted-foreground text-center py-6">
                  No upcoming posts scheduled
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
