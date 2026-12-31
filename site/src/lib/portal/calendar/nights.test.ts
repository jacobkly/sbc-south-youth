import { describe, expect, it } from "vitest";
import {
  calendarEvents,
  calendarMonth,
  canChange,
  comingFriday,
  eventNights,
  eventsOn,
  lastMonth,
  pickedDays,
  pickedFridays,
  pickedQuery,
  stillOffNote,
} from "./nights";

// Tuesday evening in Los Angeles, already Wednesday in UTC.
const now = new Date("2026-12-30T03:00:00Z");
const today = "2026-12-29";
const event = (fields: object) => ({
  id: "e1",
  title: "Test Camp",
  starts_at: "2027-02-18T23:00:00Z",
  ends_at: "2027-02-20T20:00:00Z",
  all_day: false,
  status: "published" as const,
  ...fields,
});
const february = (events: ReturnType<typeof event>[] = [], off: string[] = []) =>
  calendarMonth("2027-02-01", { off, events: calendarEvents(events, today), today });
const eventDates = (events: ReturnType<typeof event>[]) =>
  february(events)
    .days.filter(({ events }) => events.length > 0)
    .map(({ date }) => date);

describe("calendarMonth", () => {
  it("lays out every day, starting weeks on Sunday", () => {
    const month = february();
    expect(month).toMatchObject({ name: "February 2027", blanks: 1 });
    expect(month.days).toHaveLength(28);
    expect(month.days.at(-1)?.date).toBe("2027-02-28");
  });

  it("knows which Fridays are off, and says nothing about other days", () => {
    const { days } = february([], ["2027-02-19"]);
    expect([days[17].youth, days[18].youth, days[25].youth]).toEqual([null, false, true]);
  });

  it("puts an event on each of its days", () => {
    expect(eventDates([event({})])).toEqual(["2027-02-18", "2027-02-19", "2027-02-20"]);
  });

  it("doesn't count an all-day event's ending midnight, or a cancelled event", () => {
    const allDay = event({ all_day: true, starts_at: "2027-02-03T08:00:00Z", ends_at: "2027-02-05T08:00:00Z" });
    expect(eventDates([allDay, event({ status: "cancelled" })])).toEqual(["2027-02-03", "2027-02-04"]);
  });

  it("marks the days that have gone by, but not today", () => {
    const { days } = calendarMonth("2026-12-01", { off: [], events: [], today });
    const left = days.filter(({ past }) => !past).map(({ date }) => date);
    expect(left).toEqual(["2026-12-29", "2026-12-30", "2026-12-31"]);
  });
});

describe("calendarEvents", () => {
  it("sorts by day and marks drafts", () => {
    const times = { starts_at: "2027-01-09T03:00:00Z", ends_at: "2027-01-09T05:00:00Z" };
    const early = event({ id: "e2", status: "draft", ...times });
    expect(calendarEvents([event({}), early], today)).toMatchObject([
      { id: "e2", draft: true, first: "2027-01-08", last: "2027-01-08" },
      { id: "e1", draft: false, first: "2027-02-18", last: "2027-02-20" },
    ]);
  });
});

describe("picked days", () => {
  it("reads one day, or a first and last", () => {
    expect(pickedDays("2027-02-18", null, today)).toEqual({ first: "2027-02-18", last: "2027-02-18" });
    expect(pickedDays("2027-02-18", "2027-02-20", today)).toEqual({ first: "2027-02-18", last: "2027-02-20" });
  });

  it("drops a last day that's before the first or isn't a date", () => {
    expect(pickedDays("2027-02-18", "2027-02-01", today)?.last).toBe("2027-02-18");
    expect(pickedDays("2027-02-18", "soon", today)?.last).toBe("2027-02-18");
  });

  it("refuses days gone by, too far out, or that aren't dates", () => {
    for (const on of ["2026-12-28", "2028-01-01", "2027-02-30", "", undefined, ["2027-02-18"]]) {
      expect(pickedDays(on, null, today)).toBeNull();
    }
    expect(pickedDays("2027-12-31", null, today)).not.toBeNull();
    expect(lastMonth(today)).toBe("2027-12-01");
  });

  it("writes the address it reads", () => {
    for (const days of [
      { first: "2027-02-18", last: "2027-02-18" },
      { first: "2027-02-18", last: "2027-02-20" },
    ]) {
      const query = new URLSearchParams(pickedQuery(days));
      expect(pickedDays(query.get("on"), query.get("through"), today)).toEqual(days);
    }
  });

  it("finds the Fridays and events among them", () => {
    const camp = { first: "2027-02-18", last: "2027-02-20" };
    expect(pickedFridays(camp)).toEqual(["2027-02-19"]);
    expect(pickedFridays({ first: "2027-02-20", last: "2027-02-22" })).toEqual([]);
    const events = calendarEvents([event({})], today);
    expect(eventsOn(events, { first: "2027-02-20", last: "2027-02-25" })).toHaveLength(1);
    expect(eventsOn(events, { first: "2027-02-21", last: "2027-02-25" })).toEqual([]);
  });

  it("starts on the coming Friday, which can be today", () => {
    expect(comingFriday(today)).toBe("2027-01-01");
    expect(comingFriday("2027-01-08")).toBe("2027-01-08");
  });
});

describe("canChange", () => {
  it("takes only a coming Friday the calendar shows", () => {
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
