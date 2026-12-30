import { type IsoDate, weekdayOf } from "@/lib/dates";
import type { WeeklyGathering } from "./types";

/** The weekly night with the dates it isn't happening, out of every date marked off in the portal. */
export function withNightsOff<G extends Pick<WeeklyGathering, "weekday" | "skips">>(
  gathering: G,
  nights: readonly IsoDate[],
): G {
  const skips = nights.filter((night) => weekdayOf(night) === gathering.weekday);
  return skips.length > 0 ? { ...gathering, skips } : gathering;
}
