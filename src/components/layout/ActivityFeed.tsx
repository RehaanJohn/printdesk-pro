import { Activity } from "lucide-react";
import type { ShopEvent } from "@/lib/batsy";

const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });

export function ActivityFeed({ events, limit = 5 }: { events?: ShopEvent[]; limit?: number }) {
  if (!events?.length) return <p className="text-sm text-muted-foreground">No recent workstation activity.</p>;
  return (
    <ol className="pd-activity">
      {events.slice(0, limit).map((event) => (
        <li key={event.id}>
          <Activity size={13} aria-hidden />
          <div className="min-w-0">
            <p className="break-words">{event.text}</p>
            <p className="text-xs text-muted-foreground mt-1">{event.who}{event.t ? ` · ${clock.format(event.t * 1000)}` : ""}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
