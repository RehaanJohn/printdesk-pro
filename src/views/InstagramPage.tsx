"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Clock,
  TrendingUp,
  RefreshCw,
  ExternalLink,
  CloudLightning,
  Shuffle,
  X,
  Link as LinkIcon,
  Check,
  Layers,
  Share2,
  Heart,
  Download,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  useSocialMediaTracker,
  ScheduledPost,
  ScheduledPostStatus,
} from "@/hooks/useSocialMediaTracker";
import { toast } from "sonner";
import { erp, type Receipt } from "@/lib/batsy";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const STATUSES: { id: ScheduledPostStatus; label: string; color: string }[] = [
  { id: "draft", label: "Draft", color: "bg-muted text-muted-foreground border-border" },
  { id: "scheduled", label: "Scheduled", color: "bg-primary/12 text-primary border-primary/35" },
  { id: "posted", label: "Posted", color: "bg-success/12 text-success border-success/35" },
];

const PUBLISH_LABEL: Record<string, { text: string; cls: string }> = {
  queued: { text: "Approved · waiting for its time", cls: "bg-primary/10 text-primary border-primary/30" },
  processing: { text: "Instagram is processing the media", cls: "bg-holo/10 text-holo border-holo/35" },
  publishing: { text: "Sending to Instagram…", cls: "bg-holo/10 text-holo border-holo/35" },
  uncertain: { text: "Sent, awaiting confirmation from Instagram", cls: "bg-warning/12 text-warning border-warning/35" },
  published: { text: "Published", cls: "bg-success/12 text-success border-success/35" },
  failed: { text: "Publishing failed", cls: "bg-rose-500/12 text-rose-300 border-rose-500/35" },
};

/** Where a post is in Batsy's Instagram publishing. "Published" only appears once Instagram confirmed it. */
function PublishBadge({ post }: { post: { publishState?: string; permalink?: string | null; lastError?: string | null } }) {
  const info = post.publishState ? PUBLISH_LABEL[post.publishState] : undefined;
  if (!info) return null;
  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <span className={`font-display uppercase tracking-[0.09em] text-[10px] px-2 py-0.5 rounded-xs border font-semibold ${info.cls}`}>{info.text}</span>
      {post.permalink && (
        <a href={post.permalink} target="_blank" rel="noreferrer" className="text-[10px] underline text-primary">
          View on Instagram
        </a>
      )}
      {post.lastError && post.publishState !== "published" && (
        <span className="text-[10px] text-rose-400" title={post.lastError}>{post.lastError.slice(0, 60)}</span>
      )}
    </span>
  );
}

/** Preview and approve a draft for Instagram through Batsy. Approval is for exactly the version shown: the server checks the
 *  confirmation against the post's current content, so an edit afterwards needs approving again. Admin only (Batsy enforces it). */
function PostApproval({ post }: { post: { id: string; status: string } }) {
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<Receipt | null>(null);
  if (post.id.startsWith("temp-") || !["draft", "approved"].includes(post.status)) return null;
  const run = async (action: "preview" | "approve", confirm_token?: string) => {
    setBusy(true);
    try {
      setR(await erp("social", action, { id: post.id, ...(confirm_token ? { confirm_token } : {}) }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Batsy isn't reachable");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-1.5 text-xs">
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => run("preview")} className="h-8 px-2.5 rounded-xs border border-line bg-raised hover:border-brass font-display uppercase tracking-[0.09em] text-[10px] font-semibold transition-colors cursor-pointer">
          Preview for Instagram
        </button>
        {post.status === "draft" && (
          <button disabled={busy} onClick={() => run("approve")} className="h-8 px-2.5 rounded-xs border border-primary/50 text-primary hover:bg-primary/12 font-display uppercase tracking-[0.09em] text-[10px] font-semibold transition-colors cursor-pointer">
            Approve &amp; schedule
          </button>
        )}
      </div>
      {r && (
        <div className={`rounded-sm border p-2.5 space-y-1.5 ${r.state === "failed" ? "border-rose-500/40" : "border-border bg-card"}`}>
          <p>{r.say}</p>
          {r.issues.length > 0 && <ul className="list-disc pl-4 text-rose-400">{r.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
          {r.state === "awaiting_approval" && r.confirm_token && (
            <button disabled={busy} onClick={() => run("approve", r.confirm_token)} className="pd-btn pd-btn-primary h-8 text-[10px]">
              Confirm: publish publicly
            </button>
          )}
          {r.state === "queued" && <p className="text-muted-foreground">Queued. It&apos;s only on Instagram once the status above says Published.</p>}
        </div>
      )}
    </div>
  );
}

export function InstagramPage() {
  const { posts, loading, loadError, reload, addPost, updatePost, deletePost, getPostsByDate, getUpcomingPosts } =
    useSocialMediaTracker();
  
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ScheduledPostStatus>("draft");
  const [linkedModels, setLinkedModels] = useState<
    { id: string; title: string; url: string; platform: string; creator?: string }[]
  >([]);

  // Custom link sub-form state
  const [customTitle, setCustomTitle] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [showCustomLinkInput, setShowCustomLinkInput] = useState(false);

  // Trending models scraper search
  const [isScraping, setIsScraping] = useState(false);
  const [topic, setTopic] = useState("");
  const [activeTopic, setActiveTopic] = useState("");
  const [selectedModels, setSelectedModels] = useState<any[]>([]);
  const [trendingModels, setTrendingModels] = useState<any[]>([]);
  
  const isLoadingTrending = isScraping;
  const isRefetching = isScraping;

  const handleTriggerScraper = async (forcedTopic?: string | React.MouseEvent) => {
    const currentTopic = typeof forcedTopic === "string" ? forcedTopic : topic;
    setIsScraping(true);
    const toastId = toast.loading(
      currentTopic ? `Scraping "${currentTopic}" models...` : "Scraping trending models..."
    );
    try {
      const url = currentTopic
        ? `/api/scraper?topic=${encodeURIComponent(currentTopic)}`
        : "/api/scraper";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to run scraper");
      const data = await res.json();
      setActiveTopic(currentTopic);
      
      if (data.models) {
        setTrendingModels(data.models);
      }
      
      toast.success(data.message || "Successfully scraped models!", { id: toastId });
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to trigger scraper", { id: toastId });
    } finally {
      setIsScraping(false);
    }
  };

  const handleSurpriseMe = () => {
    const topics = [
      "Batman",
      "Dragon",
      "Flexi",
      "Star Wars",
      "Vase",
      "Organizer",
      "Pokemon",
      "Cosplay",
      "Tools",
    ];
    const random = topics[Math.floor(Math.random() * topics.length)];
    setTopic(random);
    handleTriggerScraper(random);
  };

  const postsForSelectedDate = getPostsByDate(selectedDate);
  const upcomingPosts = getUpcomingPosts(30);

  // Modal Handlers
  const handleOpenNewPost = () => {
    setEditingId(null);
    setCaption("");
    setDescription("");
    setStatus("draft");
    setLinkedModels([]);
    setIsModalOpen(true);
  };

  const handleEditPost = (post: ScheduledPost) => {
    setEditingId(post.id);
    setSelectedDate(post.date);
    setCaption(post.caption);
    setDescription(post.description || "");
    setStatus(post.status);
    setLinkedModels(post.linkedModels || []);
    setIsModalOpen(true);
  };

  const handleSavePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) {
      toast.error("Caption is required");
      return;
    }

    if (editingId) {
      updatePost(editingId, { date: selectedDate, caption, description, status, linkedModels });
      toast.success("Post updated successfully");
    } else {
      addPost({
        date: selectedDate,
        caption,
        description,
        status,
        linkedModels,
      });
      toast.success("Post added to schedule");
    }

    setIsModalOpen(false);
    setEditingId(null);
    setCaption("");
    setDescription("");
    setStatus("draft");
    setLinkedModels([]);
    setSelectedModels([]);
  };

  const handleDeletePost = (id: string) => {
    deletePost(id);
    toast.success("Post deleted");
    if (editingId === id) {
      setIsModalOpen(false);
      setEditingId(null);
    }
  };

  const toggleModelSelection = (model: any) => {
    setSelectedModels((prev) => {
      const isSelected = prev.some((m) => m.id === model.id);
      if (isSelected) {
        return prev.filter((m) => m.id !== model.id);
      } else {
        return [...prev, model];
      }
    });
  };

  const handleCreatePostWithSelected = () => {
    if (selectedModels.length === 0) return;
    setEditingId(null);
    setCaption("");
    setDescription("");
    setStatus("draft");
    setLinkedModels(
      selectedModels.map((m) => ({
        id: m.id,
        title: m.title,
        url: m.model_url,
        platform: m.platform || "Platform",
        creator: m.creator || "Unknown",
      }))
    );
    setIsModalOpen(true);
  };

  const handleAddCustomLink = () => {
    if (!customUrl.trim()) {
      toast.error("URL is required");
      return;
    }

    let formattedUrl = customUrl.trim();
    if (!/^https?:\/\//i.test(formattedUrl)) {
      formattedUrl = `https://${formattedUrl}`;
    }

    let titleToUse = customTitle.trim();
    if (!titleToUse) {
      try {
        titleToUse = new URL(formattedUrl).hostname;
      } catch {
        titleToUse = "Custom Link";
      }
    }

    setLinkedModels((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        title: titleToUse,
        url: formattedUrl,
        platform: "Custom Link",
        creator: "Manual",
      },
    ]);

    setCustomTitle("");
    setCustomUrl("");
    setShowCustomLinkInput(false);
    toast.success("Custom link added!");
  };

  return (
    <>
      <PageHeader
        title="Captions"
        subtitle="Find trending models to post about, write the caption, and plan the Instagram calendar."
        actions={
          <button onClick={handleOpenNewPost} className="pd-btn pd-btn-primary">
            <Plus />
            New post
          </button>
        }
      />

      {loadError && (
        <section className="pd-card p-4 mb-4 space-y-2" role="alert">
          <h2 className="pd-section-title">Could not load scheduled posts</h2>
          <p className="text-sm text-muted-foreground">Check the workstation connection. {loadError}</p>
          <button className="pd-btn pd-btn-outline" disabled={loading} onClick={() => void reload()}>Retry</button>
        </section>
      )}

      {/* Main Grid Layout - Spacious 12-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Column: Scheduled Posts & Feed (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Calendar & Date Filter Card */}
          <div className="pd-card p-4 sm:p-5 space-y-6">
            <div className="space-y-3 pb-4 border-b border-border">
              <div className="flex items-center justify-between gap-3">
                <h3 className="pd-panel-title flex items-center gap-2"><Calendar className="size-4 text-primary" />Schedule</h3>
                <label className="sr-only" htmlFor="ig-date">Pick a date</label>
                <input id="ig-date" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="pd-input !w-auto !h-8 font-mono text-xs" />
              </div>
              <DayStrip selected={selectedDate} onPick={setSelectedDate} count={(d) => posts.filter((p) => p.date === d).length} />
            </div>

            {/* Posts List for Selected Date */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="pd-eyebrow">
                  For {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  {postsForSelectedDate.length} {postsForSelectedDate.length === 1 ? "post" : "posts"}
                </span>
              </div>

              {postsForSelectedDate.length > 0 ? (
                <div className="space-y-4">
                  {postsForSelectedDate.map((post) => {
                    const statusInfo = STATUSES.find((s) => s.id === post.status);
                    return (
                      <div
                        key={post.id}
                        className="p-4 bg-raised rounded-sm border border-border space-y-3 hover:border-line transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="flex flex-col gap-1.5 items-start">
                            <span className={`font-display uppercase tracking-[0.1em] text-[10px] px-2 py-0.5 rounded-xs border font-semibold ${statusInfo?.color}`}>
                              {statusInfo?.label ?? post.status}
                            </span>
                            <PublishBadge post={post} />
                            <PostApproval post={post} />
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleEditPost(post)}
                              className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground transition-colors"
                              title="Edit Post"
                            >
                              <Edit2 className="size-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="p-1.5 hover:bg-muted rounded-md text-muted-foreground hover:text-destructive transition-colors"
                              title="Delete Post"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm font-normal leading-relaxed whitespace-pre-wrap">
                          {post.caption}
                        </p>

                        {post.description && (
                          <p className="text-xs text-muted-foreground bg-muted/50 p-2.5 rounded-lg border border-border/30 whitespace-pre-wrap">
                            {post.description}
                          </p>
                        )}

                        {post.linkedModels && post.linkedModels.length > 0 && (
                          <div className="pt-2 border-t border-border/40">
                            <div className="text-[11px] font-medium text-muted-foreground mb-1.5 flex items-center gap-1">
                              <Layers className="size-3 text-primary" />
                              <span>Attached Models & Links ({post.linkedModels.length})</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {post.linkedModels.map((lm) => (
                                <a
                                  key={lm.id}
                                  href={lm.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs bg-background hover:border-gray-500 text-foreground/90 border border-line px-2.5 py-1 rounded-md flex items-center gap-1.5 transition-colors max-w-xs truncate"
                                  title={`${lm.title} (${lm.platform})`}
                                >
                                  <ExternalLink className="size-3 shrink-0" />
                                  <span className="truncate">{lm.title}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-10 px-4 border border-dashed border-line rounded-sm space-y-3">
                  <Calendar className="size-6 mx-auto text-brass/70" />
                  <div className="font-display text-xs font-semibold uppercase tracking-[0.12em]">Nothing planned for this day</div>
                  <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                    Pick models from the trending list, or start a post for this day.
                  </p>
                  <button
                    onClick={handleOpenNewPost}
                    className="pd-btn pd-btn-outline text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                  >
                    <Plus className="size-3.5" />
                    <span>Plan a post for this day</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Posts Feed (30 days) */}
          <div className="pd-card p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="pd-panel-title flex items-center gap-2">
                <Clock className="size-4 text-primary" />
                Next 30 days
              </h3>
              <span className="font-mono text-xs text-muted-foreground">
                {upcomingPosts.length} scheduled
              </span>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {upcomingPosts.length > 0 ? (
                upcomingPosts.map((post) => {
                  const statusInfo = STATUSES.find((s) => s.id === post.status);
                  const formattedDate = new Date(post.date + "T00:00:00").toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    weekday: "short",
                  });
                  return (
                    <div
                      key={post.id}
                      className="p-3 bg-raised hover:border-line rounded-sm border border-border transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-semibold text-primary">{formattedDate}</span>
                          <span className={`font-display uppercase tracking-[0.1em] text-[10px] px-2 py-0.5 rounded-xs border font-semibold ${statusInfo?.color}`}>
                            {statusInfo?.label ?? post.status}
                          </span>
                          <PublishBadge post={post} />
                        </div>
                        <p className="text-xs text-foreground line-clamp-2 leading-relaxed">
                          {post.caption}
                        </p>
                        {post.linkedModels && post.linkedModels.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {post.linkedModels.map((lm) => (
                              <span
                                key={lm.id}
                                className="text-[10px] bg-background border border-border px-2 py-0.5 rounded text-muted-foreground truncate max-w-[140px]"
                              >
                                {lm.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleEditPost(post)}
                          className="p-1.5 hover:bg-background rounded-md text-muted-foreground hover:text-foreground transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="size-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="p-1.5 hover:bg-background rounded-md text-muted-foreground hover:text-destructive transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-muted-foreground text-center py-8">
                  No upcoming posts in the next 30 days.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Trending Models Explorer (5 cols) */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-[4.75rem] self-start">
          <div className="pd-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col space-y-3 pb-3 border-b border-border">
              <div className="flex items-center justify-between">
                <h3 className="pd-panel-title flex items-center gap-2">
                  <TrendingUp className="size-4 text-holo" />
                  <span>Trending 3D Models</span>
                  {activeTopic && (
                    <span className="flex items-center gap-1 font-sans normal-case tracking-normal text-xs font-medium bg-primary text-primary-foreground px-2 py-0.5 rounded-xs">
                      {activeTopic}
                      <button
                        onClick={() => setActiveTopic("")}
                        className="ml-0.5 hover:opacity-70 cursor-pointer"
                        title="Clear topic filter"
                      >
                        ×
                      </button>
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleTriggerScraper()}
                    disabled={isScraping}
                    className="size-9 grid place-items-center bg-primary text-primary-foreground hover:bg-primary/80 rounded-xs disabled:opacity-50 transition-colors cursor-pointer [clip-path:polygon(4px_0,100%_0,100%_calc(100%-4px),calc(100%-4px)_100%,0_100%,0_4px)]"
                    title="Sync latest models from Printables & MakerWorld"
                  >
                    <CloudLightning className={`size-4 ${isScraping ? "animate-bounce" : ""}`} />
                  </button>
                  <button
                    onClick={() => handleTriggerScraper(activeTopic)}
                    disabled={isRefetching}
                    className="size-9 grid place-items-center bg-raised hover:border-brass text-muted-foreground hover:text-foreground border border-line rounded-xs disabled:opacity-50 transition-colors cursor-pointer"
                    title="Reload from scraper"
                  >
                    <RefreshCw className={`size-4 ${isRefetching ? "animate-spin" : ""}`} />
                  </button>
                </div>
              </div>

              {/* Topic Search & Surprise Me */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Enter keyword (e.g. Star Wars, Organizer)..."
                  className="pd-input flex-1" aria-label="Topic to search"
                  onKeyDown={(e) => e.key === "Enter" && handleTriggerScraper()}
                />
                <button
                  onClick={handleSurpriseMe}
                  disabled={isScraping}
                  className="pd-btn pd-btn-ghost text-primary shrink-0"
                  title="Random trending topic"
                >
                  <Shuffle className="size-3.5" />
                  <span>Random topic</span>
                </button>
              </div>
            </div>

            {/* Selection Banner */}
            {selectedModels.length > 0 && (
              <div className="p-3 bg-primary/[0.08] border border-primary/35 rounded-sm flex items-center justify-between gap-3 pd-fade-in">
                <div className="text-xs font-medium text-primary flex items-center gap-1.5">
                  <Check className="size-4" />
                  <span>{selectedModels.length} models selected</span>
                </div>
                <button
                  onClick={handleCreatePostWithSelected}
                  className="pd-btn pd-btn-primary h-8 text-xs"
                >
                  <Plus className="size-3.5" />
                  <span>Form Post</span>
                </button>
              </div>
            )}

            {/* Trending Models List */}
            <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
              {isLoadingTrending ? (
                <div className="text-sm text-muted-foreground text-center py-10">
                  Loading trending models...
                </div>
              ) : trendingModels.length > 0 ? (
                trendingModels.map((model) => {
                  const isSelected = selectedModels.some((m) => m.id === model.id);
                  return (
                    <div
                      key={`${model.platform ?? "unknown"}-${model.external_id ?? model.id ?? Math.random()}`}
                      onClick={() => toggleModelSelection(model)}
                      className={`p-3.5 rounded-sm border space-y-2 cursor-pointer transition-all ${
                        isSelected
                          ? "bg-primary/[0.08] border-primary ring-1 ring-primary/40"
                          : "bg-raised/70 hover:bg-raised hover:border-line border-border"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} // handled by parent div onClick
                          className="mt-1 size-4 rounded-xs accent-[var(--color-primary)] cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-2">
                            <h4
                              className="text-sm font-medium leading-snug line-clamp-2"
                              title={model.title}
                            >
                              {model.title}
                            </h4>
                            <a
                              href={model.model_url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-muted-foreground hover:text-primary shrink-0 p-1"
                              title={`View on ${model.platform}`}
                            >
                              <ExternalLink className="size-3.5" />
                            </a>
                          </div>

                          <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
                            <span className="truncate">by {model.creator || "Unknown"}</span>
                            <span className="font-display uppercase tracking-[0.09em] text-[10px] font-semibold bg-card px-2 py-0.5 rounded-xs border border-line shrink-0">
                              {model.platform}
                            </span>
                          </div>

                          <div className="flex items-center gap-3.5 font-mono text-xs text-muted-foreground mt-2 tabular-nums">
                            <span className="flex items-center gap-1.5">
                              <Heart className="size-3 text-primary" strokeWidth={1.7} aria-hidden />
                              {model.likes_count?.toLocaleString() || 0}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Download className="size-3 text-holo" strokeWidth={1.7} aria-hidden />
                              {model.downloads_count?.toLocaleString() || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-sm text-muted-foreground text-center py-10 space-y-3">
                  <p>No unposted trending models found.</p>
                  <button
                    onClick={() => handleTriggerScraper()}
                    disabled={isScraping}
                    className="pd-btn pd-btn-outline text-xs px-3 py-2 mx-auto flex items-center gap-1.5 justify-center hover:bg-primary/10 hover:text-primary"
                  >
                    <CloudLightning className={`size-3.5 ${isScraping ? "animate-bounce" : ""}`} />
                    Sync Models Now
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* POP-UP POST EDITOR MODAL */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-6">
          <DialogHeader className="pb-3 border-b border-border">
            <DialogTitle className="text-lg font-semibold flex items-center gap-2">
              <Share2 className="size-5 text-primary" />
              <span>{editingId ? "Edit Scheduled Post" : "Create New Post"}</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSavePost} className="space-y-5 pt-2">
            {/* Date & Status Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="pd-label">Target Date *</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="pd-input"
                  required
                />
              </div>

              <div>
                <label className="pd-label">Status *</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ScheduledPostStatus)}
                  className="pd-input font-medium"
                >
                  {STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Caption Textarea */}
            <div>
              <label className="pd-label flex items-center justify-between">
                <span>Caption & Hashtags *</span>
                <span className="text-xs text-muted-foreground font-normal">
                  {caption.length} characters
                </span>
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write your post caption, call to action, and hashtags here..."
                className="pd-input min-h-32 resize-y leading-relaxed"
                required
              />
            </div>

            {/* Additional Description / Notes */}
            <div>
              <label className="pd-label">Additional Description / Notes</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Internal notes, image ideas, or extra links..."
                className="pd-input min-h-20 resize-y"
              />
            </div>

            {/* Linked Models & Links Section */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <label className="pd-label mb-0 flex items-center gap-1.5">
                  <Layers className="size-4 text-primary" />
                  <span>Linked Models & Resources ({linkedModels.length})</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowCustomLinkInput(!showCustomLinkInput)}
                  className="text-xs text-primary hover:underline font-medium flex items-center gap-1"
                >
                  <LinkIcon className="size-3.5" />
                  <span>{showCustomLinkInput ? "Hide Custom Link" : "+ Add Custom Link"}</span>
                </button>
              </div>

              {/* Custom Link Input Sub-form */}
              {showCustomLinkInput && (
                <div className="p-3 bg-raised rounded-sm border border-border space-y-3 pd-fade-in">
                  <div className="text-xs font-semibold text-foreground">Add Custom Model or Resource Link</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Title (e.g. Flexible Dragon)"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      className="pd-input text-xs"
                    />
                    <input
                      type="text"
                      placeholder="URL (e.g. https://...)"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      className="pd-input text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomLinkInput(false)}
                      className="px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCustomLink}
                      className="pd-btn pd-btn-primary px-3 py-1 text-xs"
                    >
                      Add Link
                    </button>
                  </div>
                </div>
              )}

              {/* List of Attached Links */}
              {linkedModels.length > 0 ? (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {linkedModels.map((lm) => (
                    <div
                      key={lm.id}
                      className="flex items-center justify-between p-2.5 bg-raised rounded-sm border border-border text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-2">
                        <span className="px-1.5 py-0.5 rounded-xs bg-card border border-line font-display uppercase tracking-[0.09em] text-[10px] font-semibold shrink-0">
                          {lm.platform || "Link"}
                        </span>
                        <a
                          href={lm.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-foreground hover:text-primary truncate"
                        >
                          {lm.title}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLinkedModels((prev) => prev.filter((m) => m.id !== lm.id))}
                        className="text-muted-foreground hover:text-destructive shrink-0 p-1"
                        title="Remove link"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  No models attached. Select models from trending explorer or add a custom link above.
                </p>
              )}
            </div>

            <DialogFooter className="pt-4 border-t border-border gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="pd-btn pd-btn-outline px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="pd-btn pd-btn-primary px-5 py-2 text-sm"
              >
                {editingId ? "Update Post" : "Save & Schedule Post"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Two weeks at a glance: tap a day, a dot per planned post. */
function DayStrip({ selected, onPick, count }: { selected: string; onPick: (d: string) => void; count: (d: string) => number }) {
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = new Date();
  const todayIso = iso(today);
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - 2 + i);
    return d;
  });
  return (
    <div className="grid grid-cols-7 sm:grid-cols-14 gap-1" role="listbox" aria-label="Days">
      {days.map((d) => {
        const v = iso(d);
        const n = count(v);
        const on = v === selected;
        return (
          <button
            key={v}
            role="option"
            aria-selected={on}
            onClick={() => onPick(v)}
            className={`h-14 rounded-xs border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${on ? "border-primary bg-primary/12" : "border-border bg-raised hover:border-brass"}`}
          >
            <span className={`font-display text-[9px] uppercase tracking-[0.12em] ${on ? "text-primary" : "text-muted-foreground"}`}>{d.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2)}</span>
            <span className={`text-sm font-mono font-semibold tabular-nums ${on ? "text-primary" : v === todayIso ? "text-holo" : "text-foreground/85"}`}>{d.getDate()}</span>
            <span className="flex gap-1 h-1.5 items-center">
              {Array.from({ length: Math.min(n, 3) }, (_, i) => <span key={i} className={`size-1 rotate-45 ${on ? "bg-primary" : "bg-holo"}`} />)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
