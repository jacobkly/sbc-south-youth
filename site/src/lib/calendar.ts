import type { SiteEvent, WeeklyGathering } from "./content/types";
import { addDays, addMonths, laDateOf, todayInLA, weekdayOf, type IsoDate } from "./dates";
import { eventItem, itemDateLabel } from "./feed";
import { formatClock } from "./schedule";

/**
 * The month calendar: youth, Sunday church, events, and nights that are
 * off. It's worked out on the server, so the browser only flips between
 * months.
 */

/** Months shown after the first one, and the most when an event is further out. */
const MONTHS_AHEAD = 3;
const MOST_MONTHS_AHEAD = 6;

export type CalendarDay = {
  kind: "event" | "off" | "youth" | "church";
  /** What's on, for screen readers, like "Youth, 7:30 PM". */
  says: string;
  /** The event's page. */
  slug?: string;
  /** Regular youth is on the same night as the event. */
  youthToo?: true;
};

export type CalendarMonth = {
  /** "2027-02". */
  id: string;
  name: string;
  year: number;
  /** Empty squares before the first. Weeks start on Sunday. */
  blanks: number;
  /** One for each day of the month, or null when nothing is on. */
  days: (CalendarDay | null)[];
  /** Everything on in this month besides the weekly nights, until it's over. */
  events: { slug: string; title: string; when: string }[];
  /** Nights still to come with no youth, even when an event is on instead, like "Friday, January 1". */
  off: string[];
};

const monthName = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long" });
const monthDay = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
const asUtc = (date: IsoDate) => new Date(`${date}T00:00:00Z`);
const monthOf = (date: IsoDate) => date.slice(0, 7);

type Weekly = Pick<WeeklyGathering, "title" | "weekday" | "startTime" | "skips">;

export function calendarMonths({
  gatherings,
  sunday,
  events,
  now,
}: {
  gatherings: Weekly[];
  sunday: Weekly;
  events: SiteEvent[];
  now: Date;
}): CalendarMonth[] {
  const today = todayInLA(now);
  const spans = events
    .filter((event) => !event.cancelled)
    .map((event) => ({
      event,
      from: laDateOf(event.startsAt),
      // An all-day event ends at midnight after its last day.
      through: event.allDay ? addDays(laDateOf(event.endsAt), -1) : laDateOf(event.endsAt),
    }))
    .sort((a, b) => a.from.localeCompare(b.from));

  // The first month with something left in it, so the last few days of one open on the next.
  let upcoming = today;
  while (!dayOf(upcoming)) upcoming = addDays(upcoming, 1);
  const firstMonth = `${monthOf(upcoming)}-01`;

  const usual = monthOf(addMonths(firstMonth, MONTHS_AHEAD));
  const furthest = monthOf(addMonths(firstMonth, MOST_MONTHS_AHEAD));
  const lastEvent = spans.map(({ through }) => monthOf(through)).filter((month) => month <= furthest).at(-1) ?? usual;
  const lastMonth = lastEvent > usual ? lastEvent : spans.some(({ from }) => monthOf(from) > furthest) ? furthest : usual;

  function isNightOff(date: IsoDate): boolean {
    return gatherings.some(({ weekday, skips }) => weekday === weekdayOf(date) && skips?.includes(date));
  }

  function dayOf(date: IsoDate): CalendarDay | null {
    const event = spans.find(({ from, through }) => from <= date && date <= through)?.event;
    const weekday = weekdayOf(date);
    const night = gatherings.find((gathering) => gathering.weekday === weekday);
    const isOff = isNightOff(date);

    if (event) {
      const { title, slug } = event;
      if (!night) return { kind: "event", says: title, slug };
      const youth = night.title.toLowerCase();
      if (isOff) return { kind: "event", says: `${title}, no ${youth}`, slug };
      return { kind: "event", says: `${title}, and ${youth}, ${formatClock(night.startTime)}`, slug, youthToo: true };
    }
    if (night && isOff) return { kind: "off", says: `No ${night.title.toLowerCase()}` };
    if (night) return { kind: "youth", says: `${night.title}, ${formatClock(night.startTime)}` };
    if (sunday.weekday === weekday) return { kind: "church", says: `${sunday.title}, ${formatClock(sunday.startTime)}` };
    return null;
  }

  const months: CalendarMonth[] = [];
  for (let first = firstMonth; monthOf(first) <= lastMonth; first = addMonths(first, 1)) {
    const next = addMonths(first, 1);
    const dates: IsoDate[] = [];
    for (let date = first; date < next; date = addDays(date, 1)) dates.push(date);
    const days = dates.map(dayOf);

    months.push({
      id: monthOf(first),
      name: monthName.format(asUtc(first)),
      year: Number(first.slice(0, 4)),
      blanks: weekdayOf(first),
      days,
      events: spans
        .filter(({ from, through }) => from < next && through >= first && through >= today)
        .map(({ event }) => ({ slug: event.slug, title: event.title, when: itemDateLabel(eventItem(event), first) })),
      off: dates.filter((date) => date >= today && isNightOff(date)).map((date) => monthDay.format(asUtc(date))),
    });
  }
  return months;
}
