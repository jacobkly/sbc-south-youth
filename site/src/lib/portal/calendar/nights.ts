import { friday } from "@/content/schedule";
import {
  addDays,
  addMonths,
  formatLongDate,
  type IsoDate,
  isIsoDate,
  laDateOf,
  todayInLA,
  weekdayOf,
} from "@/lib/dates";
import { whenLabel, type EventRow } from "@/lib/portal/events/list";

/** The Calendar screen: a month at a time, with events, and Fridays a site editor turns off or back on. */

/** How far the calendar goes, enough to plan a school year. */
export const MONTHS_AHEAD = 12;

/** An event as the calendar shows it, drafts included. */
export type CalendarEvent = {
  id: string;
  title: string;
  /** "Sat, Nov 14 · 7–9 PM". */
  when: string;
  draft: boolean;
  first: IsoDate;
  last: IsoDate;
};

export type CalendarDay = {
  date: IsoDate;
  events: CalendarEvent[];
  /** Whether youth is on, or null when it isn't a Friday. */
  youth: boolean | null;
  past: boolean;
};

export type CalendarMonth = {
  name: string;
  /** Empty squares before the first. Weeks start on Sunday. */
  blanks: number;
  days: CalendarDay[];
};

/** One day, or the first and last of a few. */
export type PickedDays = { first: IsoDate; last: IsoDate };

type CalendarSource = Pick<EventRow, "id" | "title" | "starts_at" | "ends_at" | "all_day" | "status">;

const monthYear = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });

/** The first of a date's month. */
export const monthStart = (date: IsoDate): IsoDate => `${date.slice(0, 7)}-01`;

/** The last day the calendar shows. */
function lastDay(today: IsoDate): IsoDate {
  return addDays(addMonths(monthStart(today), MONTHS_AHEAD + 1), -1);
}

/** The first of the last month the calendar shows. */
export const lastMonth = (today: IsoDate): IsoDate => monthStart(lastDay(today));

const isFriday = (date: IsoDate) => weekdayOf(date) === friday.weekday;

/** The next Friday, or today when it is one. */
export function comingFriday(today: IsoDate): IsoDate {
  return addDays(today, (friday.weekday - weekdayOf(today) + 7) % 7);
}

type EventDays = Pick<EventRow, "starts_at" | "ends_at" | "all_day">;

/** An event's first and last day. */
function eventDays(event: EventDays): { first: IsoDate; last: IsoDate } {
  const end = laDateOf(event.ends_at);
  // An all-day event ends at midnight after its last day.
  return { first: laDateOf(event.starts_at), last: event.all_day ? addDays(end, -1) : end };
}

/** Events for the calendar, soonest first. Cancelled ones leave their days free. */
export function calendarEvents(events: readonly CalendarSource[], today: IsoDate): CalendarEvent[] {
  return events
    .filter(({ status }) => status !== "cancelled")
    .map((event) => ({
      id: event.id,
      title: event.title,
      when: whenLabel(event, today),
      draft: event.status === "draft",
      ...eventDays(event),
    }))
    .sort((a, b) => a.first.localeCompare(b.first));
}

/** The events on any of these days. */
export function eventsOn(events: readonly CalendarEvent[], { first, last }: PickedDays): CalendarEvent[] {
  return events.filter((event) => event.first <= last && first <= event.last);
}

/** Every day of the month that starts on `first`. */
export function calendarMonth(
  first: IsoDate,
  { off, events, today }: { off: readonly IsoDate[]; events: readonly CalendarEvent[]; today: IsoDate },
): CalendarMonth {
  const next = addMonths(first, 1);
  const days: CalendarDay[] = [];
  for (let date = first; date < next; date = addDays(date, 1)) {
    days.push({
      date,
      events: eventsOn(events, { first: date, last: date }),
      youth: isFriday(date) ? !off.includes(date) : null,
      past: date < today,
    });
  }
  return { name: monthYear.format(new Date(`${first}T00:00:00Z`)), blanks: weekdayOf(first), days };
}

/** The Fridays among the picked days. */
export function pickedFridays({ first, last }: PickedDays): IsoDate[] {
  const fridays: IsoDate[] = [];
  for (let date = comingFriday(first); date <= last; date = addDays(date, 7)) fridays.push(date);
  return fridays;
}

/** The days an address like `?on=2027-02-18&through=2027-02-20` names, or null when the calendar can't pick them. */
export function pickedDays(on: unknown, through: unknown, today: IsoDate): PickedDays | null {
  const open = (date: unknown): date is IsoDate =>
    typeof date === "string" && isIsoDate(date) && today <= date && date <= lastDay(today);
  if (!open(on)) return null;
  return { first: on, last: open(through) && through > on ? through : on };
}

/** The other way around: the end of an address for these days. */
export function pickedQuery({ first, last }: PickedDays): string {
  return last > first ? `?on=${first}&through=${last}` : `?on=${first}`;
}

/** The Fridays an event lands on, today or later. */
export function eventNights(event: EventDays, now: Date): IsoDate[] {
  const { first, last } = eventDays(event);
  const today = todayInLA(now);
  const from = first < today ? today : first;
  const nights: IsoDate[] = [];
  const offset = (friday.weekday - weekdayOf(from) + 7) % 7;
  for (let night = addDays(from, offset); night <= last; night = addDays(night, 7)) nights.push(night);
  return nights;
}

/** "Friday, January 15", or a few of them with "and". */
export function nightNames(nights: readonly IsoDate[], now: Date): string {
  const today = todayInLA(now);
  return new Intl.ListFormat("en-US").format(nights.map((night) => formatLongDate(night, today)));
}

/** What to say when an event leaves a night that's still off, or nothing when there's none. */
export function stillOffNote(nights: readonly IsoDate[], now: Date): string {
  if (nights.length === 0) return "";
  return ` Youth is still off on ${nightNames(nights, now)}. You can turn it back on in Calendar.`;
}

/** Whether this is a coming Friday on the calendar, so nothing else gets turned off. */
export function canChange(date: unknown, now: Date): date is IsoDate {
  const days = pickedDays(date, null, todayInLA(now));
  return days !== null && isFriday(days.first);
}
