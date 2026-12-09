import type { Restaurant } from "../data/restaurants";

/** Is the shop open at `now`? null when it has no listed hours. "18:00-02:00" runs past midnight,
 *  so its early hours count for the day it opened (that day must be in `days`). */
export function isOpen(r: Pick<Restaurant, "hours" | "days">, now: Date): boolean | null {
  if (!r.hours) return null;
  const [from, to] = r.hours.split("-").map((t) => +t.slice(0, 2) * 60 + +t.slice(3, 5));
  const m = now.getHours() * 60 + now.getMinutes();
  const day = now.getDay();
  const on = (d: number) => !r.days || r.days.includes(d);
  return from < to ? on(day) && m >= from && m < to : (on(day) && m >= from) || (on((day + 6) % 7) && m < to);
}
