import type { WeeklyGathering } from "@/lib/content/types";

/** Youth, the night everything else is built around. */
export const friday: WeeklyGathering = {
  slug: "weekly-youth",
  // It has no name. Everyone just calls it "youth".
  title: "Youth",
  weekday: 5,
  startTime: "19:30",
  endTime: "21:00",
  // New Year's Day. Add a date here when there's no youth, so the calendar crosses it out.
  skips: ["2027-01-01"],
  description: "Worship and a message, then food, the cafe, and hanging out until 9:30 or 10.",
  spot: "weekly-youth",
};

/**
 * The nights that repeat every week. Pages read these through
 * `getSchedule()`, never from here. A cancelled night is posted as an
 * announcement instead of changing this file.
 */
export const gatherings: WeeklyGathering[] = [friday];

/** Sunday church, for the whole church. It shows on the calendar, but it isn't one of youth's own nights. */
export const sunday = {
  title: "Church",
  weekday: 0,
  startTime: "11:30",
  slavicStartTime: "09:00",
} as const;
