import type { Announcement, Photo, SiteEvent, WeeklyGathering } from "./content/types";
import {
  addDays,
  formatLongDate,
  formatWeekdayDate,
  laDateOf,
  laInstant,
  laTimeOf,
  todayInLA,
  weekdayOf,
  type IsoDate,
} from "./dates";
import { formatClock, formatClockRange, weekdayName } from "./schedule";

/**
 * What's coming up: each weekly night's next dates merged with one-off
 * events, plus the announcements that are live. Every
 * function takes `now`, so pages can cache the result and tests can pin
 * the clock.
 */

/** How far ahead the agenda looks, in days. */
export const AGENDA_DAYS = 56;

/** One night of a weekly gathering, or an event. */
export type FeedItem = {
  kind: "gathering" | "event";
  /** Unique in a feed, like `weekly-youth@2026-10-02` or an event id. */
  key: string;
  /** The `/events/[slug]` page. */
  slug: string;
  title: string;
  /** UTC instants. */
  startsAt: string;
  endsAt: string;
  /** The Los Angeles date it starts on. */
  date: IsoDate;
  allDay: boolean;
  locationName?: string;
  /** Left out for rooms at the church. */
  locationAddress?: string;
  photo?: Photo;
  costNote?: string;
  featured: boolean;
};

/** Every night of a gathering from one date through another. */
function gatheringNights(gathering: WeeklyGathering, from: IsoDate, through: IsoDate): FeedItem[] {
  const nights: FeedItem[] = [];
  const offset = (gathering.weekday - weekdayOf(from) + 7) % 7;
  for (let date = addDays(from, offset); date <= through; date = addDays(date, 7)) {
    if (gathering.skips?.includes(date)) continue;
    nights.push({
      kind: "gathering",
      key: `${gathering.slug}@${date}`,
      slug: gathering.slug,
      title: gathering.title,
      // From the wall clock each night, so 7 PM stays 7 PM across DST.
      startsAt: laInstant(date, gathering.startTime).toISOString(),
      endsAt: laInstant(date, gathering.endTime).toISOString(),
      date,
      allDay: false,
      locationName: gathering.locationName,
      photo: gathering.photo,
      featured: false,
    });
  }
  return nights;
}

/** An event as it shows on the agenda. */
export function eventItem(event: SiteEvent): FeedItem {
  return {
    kind: "event",
    key: event.id,
    slug: event.slug,
    title: event.title,
    startsAt: new Date(event.startsAt).toISOString(),
    endsAt: new Date(event.endsAt).toISOString(),
    date: laDateOf(event.startsAt),
    allDay: event.allDay,
    locationName: event.locationName,
    locationAddress: event.locationAddress,
    photo: event.photo,
    costNote: event.costNote,
    featured: event.featured,
  };
}

/**
 * Everything that hasn't ended yet and starts within `days` days of
 * today, soonest first. Something that ends exactly now is over, and a
 * cancelled event is left off.
 */
export function upcomingItems({
  gatherings,
  events,
  now,
  days = AGENDA_DAYS,
}: {
  gatherings: WeeklyGathering[];
  events: SiteEvent[];
  now: Date;
  days?: number;
}): FeedItem[] {
  const today = todayInLA(now);
  const lastDay = addDays(today, days);
  const items = [
    ...gatherings.flatMap((gathering) => gatheringNights(gathering, today, lastDay)),
    ...events.filter((event) => !event.cancelled).map(eventItem),
  ];
  return items
    .filter((item) => Date.parse(item.endsAt) > now.getTime() && item.date <= lastDay)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.title.localeCompare(b.title));
}

/** How far ahead Home and Events look for one-off events, in days. Big ones go up months early. */
export const EVENT_DAYS = 366;

/** Featured events that haven't ended, soonest first. Home shows the first one big. */
export function featuredItems(events: SiteEvent[], now: Date): FeedItem[] {
  return upcomingItems({ gatherings: [], events: events.filter((event) => event.featured), now, days: EVENT_DAYS });
}

/**
 * Where to get directions to: its own address, or the church's for a
 * room there. Weekly nights are always at the church.
 */
export function itemAddress(item: FeedItem, churchAddress: string): string | undefined {
  if (item.locationAddress) return item.locationAddress;
  return item.locationName || item.kind === "gathering" ? churchAddress : undefined;
}

const shortDay = (date: IsoDate) => weekdayName(weekdayOf(date)).slice(0, 3);

/** The last day it runs into. An all-day event ends at midnight after it. */
function lastDayOf(item: FeedItem): IsoDate {
  return item.allDay ? addDays(laDateOf(item.endsAt), -1) : laDateOf(item.endsAt);
}

/** Which day, like "Saturday, October 10", or "Fri, Oct 9 – Sun, Oct 11". */
export function itemDateLabel(item: FeedItem, today: IsoDate): string {
  const lastDay = lastDayOf(item);
  if (lastDay <= item.date) return formatLongDate(item.date, today);
  // The first day needs its year only when the last day falls in another one.
  return `${formatWeekdayDate(item.date, lastDay)} – ${formatWeekdayDate(lastDay, today)}`;
}

/** The day and the time together. Whole days in a row need only their dates. */
export function itemWhenLabel(item: FeedItem, today: IsoDate): string {
  const date = itemDateLabel(item, today);
  return item.allDay && lastDayOf(item) > item.date ? date : `${date}, ${itemTimeLabel(item)}`;
}

/** When it happens, like "7–9 PM", "Fri 5 PM – Sun 12 PM", or "All day". */
export function itemTimeLabel(item: FeedItem): string {
  if (item.allDay) {
    const lastDay = lastDayOf(item);
    return lastDay <= item.date ? "All day" : `All day, ${shortDay(item.date)}–${shortDay(lastDay)}`;
  }
  const endDate = laDateOf(item.endsAt);
  const start = laTimeOf(item.startsAt);
  const end = laTimeOf(item.endsAt);
  if (endDate === item.date) return formatClockRange(start, end);
  return `${shortDay(item.date)} ${formatClock(start)} – ${shortDay(endDate)} ${formatClock(end)}`;
}

/** Announcements that are published and not expired, pinned first, then newest. */
export function liveAnnouncements(announcements: Announcement[], now: Date): Announcement[] {
  const time = now.getTime();
  return announcements
    .filter((item) => Date.parse(item.publishAt) <= time && time < Date.parse(item.expiresAt))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.publishAt) - Date.parse(a.publishAt));
}
