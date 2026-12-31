import { describe, expect, it } from "vitest";
import {
  countPeople,
  firstGroup,
  groupOf,
  groupsShown,
  matches,
  parseGroup,
  payText,
  peopleGoing,
  peopleIn,
  signUpsHref,
  sortEvents,
  spotsText,
  stateOf,
  toCheckText,
  type Counts,
  type Group,
  type RegistrationStatus,
  type SignUpEvent,
} from "./list";

const NOW = new Date("2027-01-10T20:00:00Z");

function event(fields: Partial<Omit<SignUpEvent, "settings" | "counts">> = {}, more: {
  settings?: Partial<SignUpEvent["settings"]>;
  counts?: Partial<Omit<Counts, "groups">>;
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
    settings: {
      is_open: true,
      min_age: 15,
      spots: 40,
      closes_on: "2027-02-14",
      price_cents: 4000,
      how_to_pay: "Fake",
      ask_emergency: true,
      ask_food: true,
      ask_other: true,
      ...more.settings,
    },
    counts: { ...counts(), ...more.counts },
  };
}

function counts(groups: Partial<Record<Group, number>> = {}): Counts {
  const none = { check: 0, owes: 0, paid: 0, going: 0, unpaid: 0, waitlisted: 0, cancelled: 0 };
  return { taken: 0, waiting: 0, groups: { ...none, ...groups } };
}

function person(
  id: string,
  status: RegistrationStatus,
  at: { created?: string; said?: string; paid?: string; cancelled?: string } = {},
) {
  return {
    id,
    status,
    created_at: at.created ?? "2027-01-01T00:00:00Z",
    said_paid_at: at.said ?? null,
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

  it("is full once every spot is taken, and stays a waitlist while anyone is on it", () => {
    expect(stateOf(event({}, { counts: { taken: 39 } }), NOW).open).toBe(true);
    expect(stateOf(event({}, { counts: { taken: 40 } }), NOW)).toEqual({
      open: false,
      text: "Full, so new people join the waitlist",
    });
    expect(stateOf(event({}, { counts: { taken: 39, waiting: 2 } }), NOW).text).toBe("A spot is open for the waitlist");
    expect(stateOf(event({}, { counts: { taken: 37, waiting: 2 } }), NOW).text).toBe(
      "3 spots are open for the waitlist",
    );
  });

  it("is never full without a limit", () => {
    expect(stateOf(event({}, { settings: { spots: null }, counts: { taken: 900 } }), NOW).open).toBe(true);
  });
});

describe("spotsText", () => {
  it("counts the spots taken and who's waiting", () => {
    expect(spotsText(event({}, { counts: { taken: 3 } }))).toBe("3 of 40 spots taken");
    expect(spotsText(event({}, { counts: { taken: 40, waiting: 6 } }))).toBe("40 of 40 spots taken, 6 on the waitlist");
    expect(spotsText(event({}, { settings: { spots: null }, counts: { taken: 12 } }))).toBe("12 going");
  });
});

describe("groupOf", () => {
  const SAID = "2027-01-02T00:00:00Z";
  const PAID = "2027-01-03T00:00:00Z";
  it.each([
    ["says they paid", person("a", "registered", { said: SAID }), "check"],
    ["is bringing cash", person("a", "registered"), "owes"],
    ["paid, and the money was seen", person("a", "registered", { said: SAID, paid: PAID }), "paid"],
    ["never said how they're paying", person("a", "unpaid"), "unpaid"],
    ["signed up after it filled", person("a", "waitlisted"), "waitlisted"],
    ["paid just as it filled", person("a", "waitlisted", { said: SAID }), "check"],
    ["cancelled after paying", person("a", "cancelled", { said: SAID, paid: PAID }), "cancelled"],
  ] as const)("sorts someone who %s", (_, someone, group) => {
    expect(groupOf(someone, false)).toBe(group);
  });

  it("has nobody owing at a free event", () => {
    expect(groupOf(person("a", "registered"), true)).toBe("going");
  });
});

describe("the groups an event lists", () => {
  it("opens on payments to check, or else the first group with anyone in it", () => {
    expect(firstGroup(counts({ check: 2, paid: 9 }), false)).toBe("check");
    expect(firstGroup(counts({ paid: 9 }), false)).toBe("paid");
    expect(firstGroup(counts(), false)).toBe("check");
    expect(firstGroup(counts(), true)).toBe("going");
  });

  it("adds a group that isn't usual only when it has people, or it's the one open", () => {
    expect(groupsShown(counts(), true)).toEqual(["going", "waitlisted"]);
    expect(groupsShown(counts({ cancelled: 1, paid: 1 }), true)).toEqual(["paid", "going", "waitlisted", "cancelled"]);
    expect(groupsShown(counts(), false, "cancelled")).toEqual([
      "check",
      "owes",
      "paid",
      "unpaid",
      "waitlisted",
      "cancelled",
    ]);
  });
});

describe("peopleIn", () => {
  const people = [
    person("late", "waitlisted", { created: "2027-01-03T00:00:00Z" }),
    person("early", "waitlisted", { created: "2027-01-02T00:00:00Z" }),
    person("said-second", "registered", { said: "2027-01-06T00:00:00Z" }),
    person("said-first", "registered", { created: "2027-01-04T00:00:00Z", said: "2027-01-05T00:00:00Z" }),
    person("paid-second", "registered", { paid: "2027-01-06T00:00:00Z" }),
    person("paid-first", "registered", { created: "2027-01-04T00:00:00Z", paid: "2027-01-05T00:00:00Z" }),
    person("cancelled-before", "cancelled", { cancelled: "2027-01-05T00:00:00Z" }),
    person("cancelled-last", "cancelled", { cancelled: "2027-01-07T00:00:00Z" }),
  ];
  const ids = (group: Group) => peopleIn(people, group, false).map(({ id }) => id);

  it("puts the waitlist in the order people signed up", () => {
    expect(ids("waitlisted")).toEqual(["early", "late"]);
  });

  it("puts payments in the order they came, and cancelled people newest first", () => {
    expect(ids("check")).toEqual(["said-first", "said-second"]);
    expect(ids("paid")).toEqual(["paid-first", "paid-second"]);
    expect(ids("cancelled")).toEqual(["cancelled-last", "cancelled-before"]);
  });

  it("counts everyone with a spot, whether or not they've paid", () => {
    const found = countPeople(people, { price_cents: 4000, how_to_pay: "Fake" });
    expect(found).toMatchObject({ taken: 4, waiting: 2, groups: { check: 2, paid: 2, owes: 0, cancelled: 2 } });
    expect(toCheckText(found)).toBe("2 payments to check");
    expect(toCheckText(counts({ check: 1 }))).toBe("1 payment to check");
    expect(toCheckText(counts())).toBeNull();
  });
});

describe("peopleGoing", () => {
  it("lists only people with a spot, by last name", () => {
    const named = (id: string, status: RegistrationStatus, first_name: string, last_name: string) => ({
      id,
      status,
      first_name,
      last_name,
    });
    const people = [
      named("1", "registered", "Leo", "Sample"),
      named("2", "registered", "Theo", "Example"),
      named("3", "registered", "Ivy", "Example"),
      named("4", "unpaid", "Maya", "Example"),
    ];
    expect(peopleGoing(people).map(({ first_name }) => first_name)).toEqual(["Ivy", "Theo", "Leo"]);
  });
});

describe("payText", () => {
  it("says what they said, and whose account it came from", () => {
    const said_paid_at = "2027-01-02T00:00:00Z";
    expect(payText({ pay_method: "cash_app", payer_name: "Pat Example", said_paid_at })).toBe(
      "Says they paid with Cash App from Pat Example",
    );
    expect(payText({ pay_method: "cash", payer_name: null, said_paid_at: null })).toBe("Paying cash");
    expect(payText({ pay_method: null, payer_name: null, said_paid_at: null })).toBeNull();
  });
});

describe("matches", () => {
  const nadia = {
    first_name: "Nadia",
    last_name: "Example",
    phone: "(555) 555-0142",
    guardian_name: "Pat Sample",
    payer_name: "Robin Placeholder",
    guardian_phone: "555-555-0199",
  };

  it("finds someone by their name, their parent's, or whoever paid", () => {
    expect(matches(nadia, "placeholder")).toBe(true);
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
    expect(matches({ ...nadia, guardian_name: null, payer_name: null, guardian_phone: null }, "0199")).toBe(false);
  });
});

describe("links", () => {
  it("reads a group from the address", () => {
    expect(parseGroup("paid")).toBe("paid");
    expect(parseGroup("registered")).toBeNull();
    expect(parseGroup(undefined)).toBeNull();
  });

  it("names a group only when there is one", () => {
    expect(signUpsHref("camp")).toBe("/events/camp/sign-ups");
    expect(signUpsHref("camp", "paid")).toBe("/events/camp/sign-ups?group=paid");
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
