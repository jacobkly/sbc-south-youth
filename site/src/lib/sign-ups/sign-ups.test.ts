import { describe, expect, it } from "vitest";
import { ageChoices, signUpFacts, signUpsByEvent } from "./sign-ups";

const asks = { ask_emergency: true, ask_food: false, ask_other: false };
const free = { ...asks, price_cents: null };

describe("signUpsByEvent", () => {
  it("keys each event's sign-ups by its id", () => {
    const row = { event_id: "camp", state: "open", min_age: 15, spots: 40, closes_on: "2027-02-14", ...free };
    const known = { emergency: true, food: false, other: false };
    expect(signUpsByEvent([row, { ...row, event_id: "retreat", closes_on: null, price_cents: 15000 }])).toEqual({
      camp: { state: "open", minAge: 15, spots: 40, closesOn: "2027-02-14", asks: known },
      retreat: { state: "open", minAge: 15, spots: 40, price: "$150", asks: known },
    });
  });

  it("leaves out a limit that isn't set", () => {
    const row = { event_id: "picnic", state: "open", min_age: 13, spots: null, closes_on: null, ...free };
    expect(signUpsByEvent([row]).picnic).not.toHaveProperty("spots");
    expect(signUpFacts({ minAge: 13 })).toEqual(["Ages 13 and up"]);
  });

  it("closes a state it doesn't know", () => {
    const row = { event_id: "camp", state: "paused", min_age: 15, spots: 40, closes_on: null, ...free };
    expect(signUpsByEvent([row]).camp.state).toBe("closed");
  });
});

describe("signUpFacts", () => {
  it("says who, how many, and by when", () => {
    expect(signUpFacts({ minAge: 15, spots: 40, closesOn: "2027-02-14" })).toEqual([
      "Ages 15 and up",
      "40 spots",
      "Sign up by February 14",
    ]);
  });

  it("leaves out a last day that isn't set", () => {
    expect(signUpFacts({ minAge: 15, spots: 1 })).toEqual(["Ages 15 and up", "1 spot"]);
  });
});

describe("ageChoices", () => {
  it("starts at the event's youngest age", () => {
    expect(ageChoices(15).map((choice) => choice.label)).toEqual(["15 to 17", "18 or older"]);
    expect(ageChoices(17).map((choice) => choice.label)).toEqual(["17", "18 or older"]);
  });

  it("only offers adults when the event is for adults", () => {
    expect(ageChoices(18).map((choice) => choice.value)).toEqual(["adult"]);
  });
});
