import { useState } from "react";
import { Copy, RefreshCw, Sparkles, Instagram } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { useCaptionGenerator } from "@/hooks/useCaptionGenerator";
import { toast } from "sonner";

const VIBES = [
  { id: "exciting", label: "Exciting & hype" },
  { id: "behind", label: "Behind the scenes" },
  { id: "showcase", label: "Product showcase" },
  { id: "fun", label: "Fun & casual" },
];

export function InstagramPage() {
  const [item, setItem] = useState("");
  const [vibe, setVibe] = useState("showcase");
  const [details, setDetails] = useState("");
  const { generate, loading, result, error } = useCaptionGenerator();

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!item.trim()) {
      toast.error("Tell us what you printed");
      return;
    }
    await generate({ item: item.trim(), vibe, details });
  };

  const fullText = result
    ? `${result.caption}\n\n${result.hashtags.join(" ")}`
    : "";

  return (
    <AppShell>
      <PageHeader
        title="Instagram Captions"
        subtitle="AI-crafted captions for your latest prints."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={submit} className="pd-card p-5 space-y-4">
          <div>
            <label className="pd-label">Printed item</label>
            <input
              className="pd-input"
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder="e.g. Articulated dragon"
            />
          </div>

          <div>
            <label className="pd-label">Vibe</label>
            <div className="grid grid-cols-2 gap-2">
              {VIBES.map((v) => {
                const active = vibe === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVibe(v.id)}
                    className={[
                      "text-sm rounded-md border px-3 py-2.5 text-left transition-colors",
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-muted",
                    ].join(" ")}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="pd-label">Extra details</label>
            <textarea
              className="pd-input min-h-28 resize-y"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Material, color, customer story…"
            />
          </div>

          <button
            disabled={loading}
            className="pd-btn pd-btn-primary w-full disabled:opacity-60"
          >
            <Sparkles className="size-4" />
            {loading ? "Generating…" : "Generate caption"}
          </button>
          {error && (
            <div className="text-xs text-muted-foreground">
              AI service unavailable — showing a template caption.
            </div>
          )}
        </form>

        <div className="pd-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Instagram className="size-4 text-primary" />
              Generated caption
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              {fullText.length} chars
            </span>
          </div>

          {result ? (
            <>
              <div className="text-sm whitespace-pre-wrap leading-relaxed">
                {result.caption}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.hashtags.map((h) => (
                  <span
                    key={h}
                    className="text-xs font-mono px-2 py-1 rounded-md bg-muted text-muted-foreground"
                  >
                    {h}
                  </span>
                ))}
              </div>
              <div className="mt-auto pt-5 flex gap-2">
                <button
                  className="pd-btn pd-btn-ghost flex-1"
                  onClick={() => {
                    navigator.clipboard.writeText(fullText);
                    toast.success("Copied to clipboard");
                  }}
                >
                  <Copy className="size-4" /> Copy
                </button>
                <button
                  onClick={() => submit()}
                  disabled={loading}
                  className="pd-btn pd-btn-ghost flex-1"
                >
                  <RefreshCw className="size-4" /> Regenerate
                </button>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground py-12 text-center flex-1 grid place-items-center">
              Fill in the details and generate your first caption.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
