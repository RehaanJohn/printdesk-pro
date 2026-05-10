import { createFileRoute } from "@tanstack/react-router";

interface Body {
  item?: string;
  vibe?: string;
  details?: string;
}

const VIBE_GUIDE: Record<string, string> = {
  exciting: "Exciting and hype, lots of energy",
  behind: "Behind the scenes, candid workshop tone",
  showcase: "Polished product showcase, premium feel",
  fun: "Fun, casual, light, playful",
};

export const Route = createFileRoute("/api/public/caption")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as Body;
        const item = (body.item || "").trim();
        if (!item) {
          return json({ error: "item is required" }, 400);
        }

        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
          return json({
            error:
              "ANTHROPIC_API_KEY not configured. Showing local fallback.",
          }, 503);
        }

        const vibe = VIBE_GUIDE[body.vibe || "showcase"] || VIBE_GUIDE.showcase;
        const details = (body.details || "").trim();

        const prompt = `You write Instagram captions for a small 3D printing studio in Chennai, India called PrintDesk.

Item printed: ${item}
Vibe: ${vibe}
Extra details: ${details || "none"}

Write ONE Instagram caption (2-4 short lines, may use 1-2 emojis) and 6-10 relevant hashtags.
Respond ONLY as compact JSON: {"caption":"...","hashtags":["#a","#b"]}`;

        try {
          const r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
              "x-api-key": apiKey,
              "anthropic-version": "2023-06-01",
              "content-type": "application/json",
            },
            body: JSON.stringify({
              model: "claude-sonnet-4-20250514",
              max_tokens: 600,
              messages: [{ role: "user", content: prompt }],
            }),
          });

          if (!r.ok) {
            const t = await r.text();
            console.error("Anthropic error:", r.status, t);
            return json({ error: "AI service error" }, 502);
          }

          const data = (await r.json()) as {
            content?: { type: string; text?: string }[];
          };
          const text =
            data.content?.find((c) => c.type === "text")?.text || "";
          const match = text.match(/\{[\s\S]*\}/);
          if (!match) return json({ error: "Bad AI response" }, 502);
          const parsed = JSON.parse(match[0]);
          return json({
            caption: String(parsed.caption || ""),
            hashtags: Array.isArray(parsed.hashtags)
              ? parsed.hashtags.map(String)
              : [],
          });
        } catch (e) {
          console.error(e);
          return json({ error: "AI request failed" }, 500);
        }
      },
    },
  },
});

function json(obj: unknown, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
