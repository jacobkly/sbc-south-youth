/** Clear over the top of the page, out of the way going down, and back on a solid bar going up. */
export type HeaderBar = "top" | "hidden" | "shown";

export type HeaderScroll = { bar: HeaderBar; y: number };

/** Smaller moves are a resting thumb, not a direction. They add up until they count. */
const JITTER = 4;

/** What the header does once the page has scrolled to `y`, out of `max`. */
export function nextHeaderScroll(last: HeaderScroll, y: number, max: number): HeaderScroll {
  // iPhones bounce past both ends, and the bounce back isn't the person scrolling.
  const at = Math.max(0, Math.min(y, max));
  if (at <= JITTER) return { bar: "top", y: at };
  if (Math.abs(at - last.y) < JITTER) return last;
  return { bar: at > last.y ? "hidden" : "shown", y: at };
}
