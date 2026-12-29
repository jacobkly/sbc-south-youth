import { describe, expect, it } from "vitest";
import { calendarMonths } from "./calendar";
import type { SiteEvent, WeeklyGathering } from "./content/types";

const youth: WeeklyGathering = {
  slug: "weekly-youth",
  title: "Youth",
  weekday: 5,
  startTime: "19:30",
  endTime: "21:00",
  description: "Worship and a message.",
  skips: ["2027-01-01"],
};

const church = { title: "Church", weekday: 0, startTime: "11:30" };

const retreat: SiteEvent = {
  id: "e1",
  slug: "retreat",
  title: "Retreat",
  startsAt: "2027-02-18T17:00:00-08:00",
  endsAt: "2027-02-20T12:00:00-08:00",
  allDay: false,
  featured: true,
};

const now = new Date("2026-12-29T12:00:00-08:00");
const months = (events: SiteEvent[] = [], at = now) => calendarMonths({ gatherings: [youth], sunday: church, events, now: at });
const day = (events: SiteEvent[], month: number, date: number) => months(events)[month].days[date - 1];

describe("calendarMonths", () => {
  it("starts with this month in Los Angeles and runs three more", () => {
    expect(months().map(({ id }) => id)).toEqual(["2026-12", "2027-01", "2027-02", "2027-03"]);
    // 11 PM on New Year's Eve in LA is already January in UTC.
    expect(months([], new Date("2026-12-31T23:00:00-08:00"))[0].id).toBe("2026-12");
  });

  it("lines the first up under its weekday, with every day of the month", () => {
    const [, january, february] = months();
    expect([january.name, january.year, january.blanks, january.days.length]).toEqual(["January", 2027, 5, 31]);
    expect([february.blanks, february.days.length]).toEqual([1, 28]);
  });

  it("marks youth and church, and leaves other days plain", () => {
    expect(day([], 1, 8)).toEqual({ kind: "youth", says: "Youth, 7:30 PM" });
    expect(day([], 1, 10)).toEqual({ kind: "church", says: "Church, 11:30 AM" });
    expect(day([], 1, 11)).toBeNull();
  });

  it("crosses out a night that's skipped, and lists it", () => {
    expect(day([], 1, 1)).toEqual({ kind: "off", says: "No youth" });
    expect(months()[1].off).toEqual(["Friday, January 1"]);
    expect(months()[2].off).toEqual([]);
  });

  it("marks every day of an event, over the weekly night it covers", () => {
    const february = months([retreat])[2];
    expect([17, 18, 19, 20, 21].map((date) => february.days[date - 1]?.kind)).toEqual([
      undefined,
      "event",
      "event",
      "event",
      "church",
    ]);
    expect(february.days[17]).toEqual({ kind: "event", says: "Retreat", slug: "retreat" });
    expect(february.events).toEqual([{ slug: "retreat", title: "Retreat", when: "Thu, Feb 18 – Sat, Feb 20" }]);
  });

  it("leaves the midnight an all-day event ends at off the calendar", () => {
    const allDay = { ...retreat, allDay: true, startsAt: "2027-02-18T00:00:00-08:00", endsAt: "2027-02-20T00:00:00-08:00" };
    expect(day([allDay], 2, 19)?.kind).toBe("event");
    expect(day([allDay], 2, 20)).toBeNull();
  });

  it("puts an event that crosses into the next month in both", () => {
    const over = { ...retreat, startsAt: "2027-01-30T17:00:00-08:00", endsAt: "2027-02-01T12:00:00-08:00" };
    const all = months([over]);
    expect([all[1].days[30]?.kind, all[2].days[0]?.kind]).toEqual(["event", "event"]);
    expect([all[1].events.length, all[2].events.length]).toEqual([1, 1]);
  });

  it("leaves out a cancelled event", () => {
    expect(day([{ ...retreat, cancelled: {} }], 2, 18)).toBeNull();
    expect(months([{ ...retreat, cancelled: {} }])[2].events).toEqual([]);
  });

  it("reaches a later event, up to six months ahead", () => {
    const may = { ...retreat, startsAt: "2027-05-08T09:00:00-07:00", endsAt: "2027-05-08T12:00:00-07:00" };
    expect(months([may]).at(-1)?.id).toBe("2027-05");
    const nextYear = { ...retreat, startsAt: "2027-12-08T09:00:00-08:00", endsAt: "2027-12-08T12:00:00-08:00" };
    expect(months([nextYear]).at(-1)?.id).toBe("2027-06");
  });
});
