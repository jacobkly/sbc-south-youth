/** Scrolling less than this in one go doesn't count, so a resting finger can't make the bar flicker. */
const JITTER = 4;

/** How the page is scrolled. `max` is the furthest down it goes. */
export type ScrollSpot = { y: number; max: number };

/**
 * Whether the phone's top bar is tucked away. It goes when scrolling down
 * past its own height, and comes back the moment the page scrolls up.
 * iPhones bounce past both ends, which isn't scrolling, so spots are held to
 * the page. Returns the spot to measure the next scroll from.
 */
export function tuckBar(
  before: { tucked: boolean; from: number },
  spot: ScrollSpot,
  barHeight: number,
): { tucked: boolean; from: number } {
  const y = Math.min(Math.max(spot.y, 0), Math.max(spot.max, 0));
  if (y <= barHeight) return { tucked: false, from: y };
  const moved = y - before.from;
  if (Math.abs(moved) < JITTER) return before;
  return { tucked: moved > 0, from: y };
}
