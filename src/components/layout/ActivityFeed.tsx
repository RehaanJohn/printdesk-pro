import type { ShopEvent } from "@/lib/batsy";

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

export function ActivityFeed({ events, limit = 5 }: { events?: ShopEvent[]; limit?: number }) {
  if (!events?.length) return <p className="text-sm text-muted-foreground">No recent workstation activity.</p>;
  return (
    <ol className="pd-activity">
      {events.slice(0, limit).map((event) => (
        <li key={event.id}>
          <svg width="13" height="13" viewBox="0 0 12 12" fill="none" aria-hidden>
            <polygon points="6,1 11,6 6,11 1,6" stroke="currentColor" strokeWidth="1.35" fill="var(--card)" />
          </svg>
          <div className="min-w-0">
            <p className="break-words text-foreground/95 leading-snug">{event.text}</p>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">{event.who}{event.t ? ` · ${clock.format(event.t * 1000)}` : ""}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
