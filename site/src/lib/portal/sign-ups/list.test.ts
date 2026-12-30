import { describe, expect, it } from "vitest";
import {
  countStatuses,
  matches,
  parseStatus,
  peopleIn,
  signUpsHref,
  sortEvents,
  spotsText,
  stateOf,
  type RegistrationStatus,
  type SignUpEvent,
} from "./list";

const NOW = new Date("2027-01-10T20:00:00Z");

function event(fields: Partial<Omit<SignUpEvent, "settings" | "counts">> = {}, more: {
  settings?: Partial<SignUpEvent["settings"]>;
  counts?: Partial<SignUpEvent["counts"]>;
} = {}): SignUpEvent {
  return {
    id: "camp",
    title: "Example Camp",
    slug: "example-camp",
    starts_at: "2027-02-18T08:00:00Z",
    ends_at: "2027-02-21T08:00:00Z",
    all_day: true,
    status: "published",
    ...fields,
    settings: { is_open: true, min_age: 15, spots: 40, closes_on: "2027-02-14", how_to_pay: "Fake", ...more.settings },
    counts: { waitlisted: 0, registered: 0, cancelled: 0, ...more.counts },
  };
}

function person(id: string, status: RegistrationStatus, at: { created?: string; paid?: string; cancelled?: string }) {
  return {
    id,
    status,
    created_at: at.created ?? "2027-01-01T00:00:00Z",
    paid_at: at.paid ?? null,
    cancelled_at: at.cancelled ?? null,
  };
}

describe("stateOf", () => {
  it("is open until its last day is over", () => {
    expect(stateOf(event(), NOW)).toEqual({ open: true, text: "Open through February 14" });
    expect(stateOf(event({}, { settings: { closes_on: null } }), NOW)).toEqual({ open: true, text: "Open" });
    // 11 PM on February 14 in Los Angeles, then an hour later.
    expect(stateOf(event(), new Date("2027-02-15T07:00:00Z")).open).toBe(true);
    expect(stateOf(event(), new Date("2027-02-15T08:00:00Z")).text).toBe("Closed after February 14");
  });

  it("says why sign-ups are closed", () => {
    expect(stateOf(event({}, { settings: { is_open: false } }), NOW).text).toBe("Closed");
    expect(stateOf(event({ status: "draft" }), NOW).text).toBe("Opens when the event is published");
    expect(stateOf(event({ status: "cancelled" }), NOW).text).toBe("Closed, since the event is cancelled");
    expect(stateOf(event(), new Date("2027-02-18T08:00:00Z")).text).toBe("Closed, since the event has started");
  });

  it("is full once every spot is paid for, not when the waitlist is long", () => {
    expect(stateOf(event({}, { counts: { waitlisted: 60, registered: 39 } }), NOW).open).toBe(true);
    expect(stateOf(event({}, { counts: { registered: 40 } }), NOW)).toEqual({ open: false, text: "Full" });
  });
});

describe("spotsText", () => {
  it("counts the spots taken and who's waiting", () => {
    expect(spotsText(event({}, { counts: { registered: 3 } }))).toBe("3 of 40 spots taken");
    expect(spotsText(event({}, { counts: { registered: 3, waitlisted: 6 } }))).toBe(
      "3 of 40 spots taken, 6 on the waitlist",
    );
  });
});

describe("peopleIn", () => {
  const people = [
    person("late", "waitlisted", { created: "2027-01-03T00:00:00Z" }),
    person("early", "waitlisted", { created: "2027-01-02T00:00:00Z" }),
    person("paid-second", "registered", { created: "2027-01-01T00:00:00Z", paid: "2027-01-06T00:00:00Z" }),
    person("paid-first", "registered", { created: "2027-01-04T00:00:00Z", paid: "2027-01-05T00:00:00Z" }),
    person("cancelled-before", "cancelled", { cancelled: "2027-01-05T00:00:00Z" }),
    person("cancelled-last", "cancelled", { cancelled: "2027-01-07T00:00:00Z" }),
  ];
  const ids = (status: RegistrationStatus) => peopleIn(people, status).map(({ id }) => id);

  it("puts the waitlist in the order people signed up", () => {
    expect(ids("waitlisted")).toEqual(["early", "late"]);
  });

  it("puts registered people in the order they paid, and cancelled ones newest first", () => {
    expect(ids("registered")).toEqual(["paid-first", "paid-second"]);
    expect(ids("cancelled")).toEqual(["cancelled-last", "cancelled-before"]);
  });

  it("counts each status", () => {
    expect(countStatuses(people)).toEqual({ waitlisted: 2, registered: 2, cancelled: 2 });
  });
});

describe("matches", () => {
  const nadia = {
    first_name: "Nadia",
    last_name: "Example",
    phone: "(555) 555-0142",
    guardian_name: "Pat Sample",
    guardian_phone: "555-555-0199",
  };

  it("finds someone by their name or their parent's, since a parent often pays", () => {
    expect(matches(nadia, "nadia ex")).toBe(true);
    expect(matches(nadia, "SAMPLE")).toBe(true);
    expect(matches(nadia, "leo")).toBe(false);
  });

  it("finds a phone number however it's typed, from three digits", () => {
    expect(matches(nadia, "555.555.0142")).toBe(true);
    expect(matches(nadia, "0199")).toBe(true);
    expect(matches(nadia, "01")).toBe(false);
  });

  it("finds everyone when the search is blank, and works without a parent", () => {
    expect(matches(nadia, "  ")).toBe(true);
    expect(matches({ ...nadia, guardian_name: null, guardian_phone: null }, "0199")).toBe(false);
  });
});

describe("links", () => {
  it("reads a status from the address, or the waitlist", () => {
    expect(parseStatus("registered")).toBe("registered");
    expect(parseStatus("paid")).toBe("waitlisted");
    expect(parseStatus(undefined)).toBe("waitlisted");
  });

  it("leaves the waitlist out of the address", () => {
    expect(signUpsHref("camp")).toBe("/sign-ups/camp");
    expect(signUpsHref("camp", "registered")).toBe("/sign-ups/camp?status=registered");
  });
});

describe("sortEvents", () => {
  it("puts coming events soonest first, and past ones latest first", () => {
    const at = (id: string, day: string) => event({ id, starts_at: `${day}T08:00:00Z`, ends_at: `${day}T20:00:00Z` });
    const { coming, past } = sortEvents(
      [at("summer", "2027-07-01"), at("old", "2026-07-01"), at("winter", "2027-02-01"), at("fall", "2026-10-01")],
      NOW,
    );
    expect(coming.map(({ id }) => id)).toEqual(["winter", "summer"]);
    expect(past.map(({ id }) => id)).toEqual(["fall", "old"]);
  });
});
