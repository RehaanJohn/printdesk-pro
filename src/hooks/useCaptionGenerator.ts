import { useState } from "react";

export interface CaptionInput {
  item: string;
  vibe: string;
  details: string;
}

export interface CaptionResult {
  caption: string;
  hashtags: string[];
}

export function useCaptionGenerator() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CaptionResult | null>(null);

  const generate = async (input: CaptionInput) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/public/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate");
      setResult(data as CaptionResult);
      return data as CaptionResult;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      // graceful fallback
      const fallback = buildFallback(input);
      setResult(fallback);
      return fallback;
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, result, generate, setResult };
}

function buildFallback(input: CaptionInput): CaptionResult {
  const tone: Record<string, string> = {
    "exciting": `Fresh off the printer 🔥 — a brand new ${input.item}, layer by layer.`,
    "behind": `Behind the scenes at the workshop: another ${input.item} taking shape.`,
    "showcase": `Introducing our latest ${input.item}. Precision printed, made in Chennai.`,
    "fun": `Just a ${input.item} chilling on the print bed ✨`,
  };
  const key =
    Object.keys(tone).find((k) => input.vibe.toLowerCase().includes(k)) ||
    "showcase";
  const caption = `${tone[key]}${input.details ? "\n\n" + input.details : ""}`;
  return {
    caption,
    hashtags: [
      "#3dprinting",
      "#madeinchennai",
      "#printdesk",
      "#3dprinted",
      "#makers",
      "#chennai",
    ],
  };
}
