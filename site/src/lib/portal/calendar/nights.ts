import { friday } from "@/content/schedule";
import { addDays, type IsoDate, laDateOf, todayInLA, weekdayOf } from "@/lib/dates";
import { weekdayName } from "@/lib/schedule";
import type { EventRow } from "@/lib/portal/events/list";

/** The Calendar screen's coming Fridays, which a site editor turns off or back on. */

/** Half a year, enough to plan around holidays. */
export const WEEKS_AHEAD = 26;

export type Night = {
  date: IsoDate;
  /** "Friday 8", under its month. */
  label: string;
  on: boolean;
  /** Events that night, drafts included. */
  events: { id: string; title: string }[];
};

export type NightMonth = { id: string; name: string; nights: Night[] };

type NightEvent = Pick<EventRow, "id" | "title" | "starts_at" | "ends_at" | "all_day" | "status">;

const monthYear = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });

/** The coming Fridays, tonight included. */
function comingNights(now: Date): IsoDate[] {
  const today = todayInLA(now);
  const first = addDays(today, (friday.weekday - weekdayOf(today) + 7) % 7);
  return Array.from({ length: WEEKS_AHEAD }, (_, week) => addDays(first, week * 7));
}

function isOn(event: NightEvent, date: IsoDate): boolean {
  if (event.status === "cancelled") return false;
  // An all-day event ends at midnight after its last day.
  const last = event.all_day ? addDays(laDateOf(event.ends_at), -1) : laDateOf(event.ends_at);
  return laDateOf(event.starts_at) <= date && date <= last;
}

/** The coming Fridays by month. */
export function comingMonths({
  off,
  events,
  now,
}: {
  off: readonly IsoDate[];
  events: readonly NightEvent[];
  now: Date;
}): NightMonth[] {
  const months: NightMonth[] = [];
  for (const date of comingNights(now)) {
    const id = date.slice(0, 7);
    if (months.at(-1)?.id !== id) {
      months.push({ id, name: monthYear.format(new Date(`${date}T00:00:00Z`)), nights: [] });
    }
    months.at(-1)?.nights.push({
      date,
      label: `${weekdayName(friday.weekday)} ${Number(date.slice(8))}`,
      on: !off.includes(date),
      events: events.filter((event) => isOn(event, date)).map(({ id, title }) => ({ id, title })),
    });
  }
  return months;
}

/** Whether this is one of the nights the screen lists, so nothing else gets turned off. */
export function canChange(date: unknown, now: Date): date is IsoDate {
  return typeof date === "string" && comingNights(now).includes(date);
}
