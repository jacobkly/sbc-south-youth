import { describe, expect, it } from "vitest";
import { canChange, comingMonths, eventNights, stillOffNote, WEEKS_AHEAD } from "./nights";

// Tuesday evening in Los Angeles, already Wednesday in UTC.
const now = new Date("2026-12-30T03:00:00Z");
const event = (fields: object) => ({
  id: "e1",
  title: "Test Camp",
  starts_at: "2027-02-18T23:00:00Z",
  ends_at: "2027-02-20T20:00:00Z",
  all_day: false,
  status: "published" as const,
  ...fields,
});
const nights = (events: ReturnType<typeof event>[] = [], off: string[] = []) =>
  comingMonths({ off, events, now }).flatMap((month) => month.nights);

describe("comingMonths", () => {
  it("lists every coming Friday by month", () => {
    const months = comingMonths({ off: [], events: [], now });
    expect(months.slice(0, 2).map(({ name, nights }) => [name, nights.map(({ label }) => label)])).toEqual([
      ["January 2027", ["Friday 1", "Friday 8", "Friday 15", "Friday 22", "Friday 29"]],
      ["February 2027", ["Friday 5", "Friday 12", "Friday 19", "Friday 26"]],
    ]);
    expect(nights()).toHaveLength(WEEKS_AHEAD);
  });

  it("starts with tonight on a Friday", () => {
    const friday = new Date("2027-01-09T04:00:00Z");
    expect(comingMonths({ off: [], events: [], now: friday })[0].nights[0].date).toBe("2027-01-08");
  });

  it("knows which nights are off", () => {
    expect(nights([], ["2027-01-01"]).slice(0, 2).map(({ on }) => on)).toEqual([false, true]);
  });

  it("names an event on that night, even one that starts the day before", () => {
    const found = nights([event({})]).filter(({ events }) => events.length > 0);
    expect(found).toMatchObject([{ date: "2027-02-19", events: [{ id: "e1", title: "Test Camp" }] }]);
  });

  it("doesn't count an all-day event's ending midnight, or a cancelled event", () => {
    const allDay = event({ all_day: true, starts_at: "2027-01-06T08:00:00Z", ends_at: "2027-01-08T08:00:00Z" });
    const cancelled = event({ status: "cancelled" });
    expect(nights([allDay, cancelled]).every(({ events }) => events.length === 0)).toBe(true);
  });
});

describe("canChange", () => {
  it("takes only a listed Friday", () => {
    expect(canChange("2027-01-08", now)).toBe(true);
    expect(canChange("2027-01-09", now)).toBe(false);
    expect(canChange("2026-12-25", now)).toBe(false);
    expect(canChange("2030-01-04", now)).toBe(false);
    expect(canChange("Friday", now)).toBe(false);
    expect(canChange(null, now)).toBe(false);
  });
});

describe("eventNights", () => {
  it("finds the Friday inside a camp, and none in a weekday event", () => {
    expect(eventNights(event({}), now)).toEqual(["2027-02-19"]);
    const tuesday = event({ starts_at: "2027-01-06T02:00:00Z", ends_at: "2027-01-06T04:00:00Z" });
    expect(eventNights(tuesday, now)).toEqual([]);
  });

  it("finds every Friday of a long one", () => {
    const trip = event({ starts_at: "2027-06-11T17:00:00Z", ends_at: "2027-06-19T01:00:00Z" });
    expect(eventNights(trip, now)).toEqual(["2027-06-11", "2027-06-18"]);
  });

  it("leaves out an all-day event's ending midnight, and a Friday that's gone by", () => {
    const allDay = event({ all_day: true, starts_at: "2027-01-06T08:00:00Z", ends_at: "2027-01-08T08:00:00Z" });
    expect(eventNights(allDay, now)).toEqual([]);
    const trip = event({ starts_at: "2027-06-11T17:00:00Z", ends_at: "2027-06-19T01:00:00Z" });
    expect(eventNights(trip, new Date("2027-06-13T19:00:00Z"))).toEqual(["2027-06-18"]);
  });
});

describe("stillOffNote", () => {
  it("names the nights, or says nothing", () => {
    expect(stillOffNote([], now)).toBe("");
    expect(stillOffNote(["2027-01-08"], now)).toContain("Youth is still off on Friday, January 8");
  });
});
