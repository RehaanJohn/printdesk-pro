// KEEP IN STEP with dreamforge/src/lib/schedule.ts: the website promises dates with the same rules this queue suggests.
// When an order will be ready, worked out from the real print queue (open orders in Supabase), one printer running
// around the clock.
//
// The rule, in order of who prints first:
//   • every order gets a deadline. A customer's "need it by" date is a hard deadline. An order without one gets a soft
//     one: FLEX_DAYS after it was placed, or its "deliver no earlier than" date if that is later. So a flexible order can
//     be moved back for someone with a real deadline, but only so far: it is never starved.
//   • earliest deadline first (hard before soft on the same day, then first come first served). The print already on
//     the printer stays first.
//   • a new "need it by" date is only offered when the queue can meet it without making any order miss its deadline.
// Dates are calendar days in India (YYYY-MM-DD); a deadline is the end of that day. A print is "ready" PACK_DAYS after
// it comes off the printer (cleanup, finishing, packing).

export const HOURS_PER_DAY = 24;
export const FLEX_DAYS = 7;
export const PACK_DAYS = 1;
export const UNKNOWN_HOURS = 4;     // an order whose print time isn't known yet (staff will slice it)
export const HOURS_PER_ITEM = 3;    // a shop item or design line without its own estimate, per unit
export const MAX_DAYS_AHEAD = 90;   // the furthest date we'll search or accept
const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;

export interface QueueOrder {
  id: string;
  hours: number;            // print hours (0 or missing = unknown)
  created: string;          // ISO time it was placed
  due?: string | null;      // "need it by" (YYYY-MM-DD): a hard deadline
  earliest?: string | null; // "deliver no earlier than" (YYYY-MM-DD)
  printing?: boolean;       // on the printer now
}

export interface Slot { id: string; start: number; finish: number; ready: string; deadline: string; hard: boolean; late: boolean }

/** Today's date in India, or the date of a time. */
export function istDay(t: number | string | Date = Date.now()): string {
  return new Date(new Date(t).getTime() + IST).toISOString().slice(0, 10);
}

/** A YYYY-MM-DD date `n` days after another. */
export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}

export function isDay(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && istDayValid(value);
}
function istDayValid(d: string) { const t = Date.parse(`${d}T00:00:00Z`); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d; }

export function hoursOf(o: Pick<QueueOrder, "hours">) {
  return Number.isFinite(o.hours) && o.hours > 0 ? o.hours : UNKNOWN_HOURS;
}

function deadlineOf(o: QueueOrder): { day: string; hard: boolean } {
  if (o.due) return { day: o.due, hard: true };
  const soft = addDays(istDay(o.created), FLEX_DAYS);
  return { day: o.earliest && o.earliest > soft ? o.earliest : soft, hard: false };
}

/** The queue in print order, each with when it finishes and is ready. `now` = ms. */
export function schedule(orders: QueueOrder[], now = Date.now()): Slot[] {
  const keyed = orders.map((o, i) => ({ o, i, at: Date.parse(o.created) || 0, ...deadlineOf(o) }));
  keyed.sort((a, b) =>
    Number(!!b.o.printing) - Number(!!a.o.printing)
    || a.day.localeCompare(b.day)
    || Number(b.hard) - Number(a.hard)
    || a.at - b.at  // (as times: Supabase writes +00:00, JavaScript Z)
    || a.i - b.i);  // then the order they were given in (a new order is added last)
  let t = now;
  return keyed.map(({ o, day, hard }) => {
    const start = t;
    t += (hoursOf(o) / HOURS_PER_DAY) * DAY;
    let ready = addDays(istDay(t), PACK_DAYS);
    if (o.earliest && o.earliest > ready) ready = o.earliest; // printed early, delivered on their day
    return { id: o.id, start, finish: t, ready, deadline: day, hard, late: ready > day };
  });
}

/** Would adding this order keep every promise? (Orders already late before it came aren't held against it.) */
export function fits(queue: QueueOrder[], order: QueueOrder, now = Date.now()): boolean {
  const lateBefore = new Set(schedule(queue, now).filter((s) => s.late).map((s) => s.id));
  return schedule([...queue, order], now).every((s) => !s.late || lateBefore.has(s.id));
}

export interface Estimate {
  ready: string;        // when it will be ready with no date asked for
  earliestDue: string;  // the soonest "need it by" date we can promise
  ahead: number;        // orders before it
  hoursAhead: number;   // print hours before it
}

/** What checkout shows for a new order of `hours`, placed now. */
export function estimate(queue: QueueOrder[], hours: number, now = Date.now(), earliest?: string | null): Estimate {
  const me: QueueOrder = { id: "__new__", hours, created: new Date(now).toISOString(), earliest: earliest || null };
  const plan = schedule([...queue, me], now);
  const i = plan.findIndex((s) => s.id === me.id);
  const today = istDay(now);
  let earliestDue = addDays(today, MAX_DAYS_AHEAD);
  for (let d = addDays(today, PACK_DAYS); d <= addDays(today, MAX_DAYS_AHEAD); d = addDays(d, 1)) {
    if (earliest && d < earliest) continue;
    if (fits(queue, { ...me, due: d }, now)) { earliestDue = d; break; }
  }
  const before = plan.slice(0, i);
  return { ready: plan[i].ready, earliestDue, ahead: before.length, hoursAhead: Math.round(before.reduce((t, s) => t + (s.finish - s.start), 0) / 3_600_000 * 10) / 10 };
}

/** Checks a customer's dates against the queue. Returns an error message, or "" when they're fine. */
export function checkDates(queue: QueueOrder[], hours: number, due: string | null, earliest: string | null, now = Date.now()): string {
  const today = istDay(now);
  const last = addDays(today, MAX_DAYS_AHEAD);
  for (const d of [due, earliest]) if (d !== null && (!isDay(d) || d <= today || d > last)) return "Pick dates between tomorrow and three months from now.";
  if (due && earliest && earliest > due) return "The “no earlier than” date is after the “need it by” date.";
  if (!due) return "";
  const { earliestDue } = estimate(queue, hours, now, earliest);
  return due < earliestDue ? `The printer queue is full until then. The soonest we can promise is ${prettyDay(earliestDue)}.` : "";
}

/** "Tue, 23 Dec" */
export function prettyDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** Supabase order rows (open, in-house) -> the queue. */
export function queueFromRows(rows: Record<string, unknown>[]): QueueOrder[] {
  return rows
    .filter((r) => ["pending", "printing"].includes(String(r.status ?? "").toLowerCase()) && !r.is_outsourced && r.order_mode !== "enquiry")
    .map((r) => ({
      id: String(r.id), hours: Number(r.print_hours) || 0, created: String(r.created_at ?? new Date().toISOString()),
      due: isDay(r.due_date) ? (r.due_date as string) : null, earliest: isDay(r.earliest_date) ? (r.earliest_date as string) : null,
      printing: String(r.status).toLowerCase() === "printing",
    }));
}

/** Print hours for a cart: each line's own estimate × quantity, else HOURS_PER_ITEM per unit. */
export function cartHours(lines: { quantity: number; hours?: number | null }[]): number {
  return Math.round(lines.reduce((t, l) => t + (l.hours && l.hours > 0 ? l.hours : HOURS_PER_ITEM) * Math.max(1, l.quantity), 0) * 100) / 100;
}
