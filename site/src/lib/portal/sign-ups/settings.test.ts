import { describe, expect, it } from "vitest";
import { checkSettings, copySettings, isFree, settingsValues, signUpCost, type SettingsValues } from "./settings";

// Thursday, February 18, 2027 at midnight in Los Angeles.
const STARTS = "2027-02-18T08:00:00Z";
const camp: SettingsValues = {
  isOpen: true,
  price: "40",
  howToPay: "Pay the fake account.",
  spots: "40",
  minAge: "15",
  closesOn: "2027-02-14",
  askEmergency: true,
  askFood: true,
  askOther: false,
};
const check = (values: Partial<SettingsValues>, taken = 0) => checkSettings({ ...camp, ...values }, STARTS, taken);

describe("checkSettings", () => {
  it("turns the form into the columns to save", () => {
    expect(check({ spots: " 40 ", price: "$40.00" })).toEqual({
      ok: true,
      row: {
        is_open: true,
        min_age: 15,
        spots: 40,
        closes_on: "2027-02-14",
        price_cents: 4000,
        how_to_pay: "Pay the fake account.",
        ask_emergency: true,
        ask_food: true,
        ask_other: false,
      },
    });
  });

  it("takes no last day and no limit", () => {
    expect(check({ closesOn: "", spots: "" })).toMatchObject({ ok: true, row: { closes_on: null, spots: null } });
  });

  it("is free without a price, and drops a way to pay left in the form", () => {
    expect(check({ price: " " })).toMatchObject({
      ok: true,
      row: { is_open: true, price_cents: null, how_to_pay: null },
    });
  });

  it("needs to know how to pay once there's a price", () => {
    expect(check({ howToPay: "" })).toEqual({
      ok: false,
      errors: { howToPay: "Say how to pay." },
    });
  });

  it.each([
    ["0", "Enter an amount, like 40, or leave it empty if it's free."],
    ["forty", "Enter an amount, like 40, or leave it empty if it's free."],
    ["1000.01", "That's more than $1,000. Check the price."],
  ])("refuses %j as the price", (price, message) => {
    expect(check({ price })).toEqual({ ok: false, errors: { price: message } });
  });

  it.each([
    ["0", "Enter a whole number, like 40."],
    ["4.5", "Enter a whole number, like 40."],
    ["1001", "That's more than 1,000. Check the number."],
  ])("refuses %j spots", (spots, message) => {
    expect(check({ spots })).toEqual({ ok: false, errors: { spots: message } });
  });

  it("keeps at least as many spots as people who have one", () => {
    expect(check({ spots: "11" }, 12)).toEqual({
      ok: false,
      errors: { spots: "12 people already have a spot, so there can't be fewer." },
    });
    expect(check({ spots: "12" }, 12).ok).toBe(true);
    expect(check({ spots: "" }, 12).ok).toBe(true);
  });

  it.each(["", "9", "19", "abc"])("refuses %j as the youngest age", (minAge) => {
    expect(check({ minAge })).toEqual({ ok: false, errors: { minAge: "Enter an age from 10 to 18." } });
  });

  it("takes a last day up to the day it starts", () => {
    expect(check({ closesOn: "2027-02-18" }).ok).toBe(true);
    expect(check({ closesOn: "2027-02-19" })).toEqual({
      ok: false,
      errors: { closesOn: "Pick a day by Feb 18, 2027, when it starts." },
    });
    expect(check({ closesOn: "soon" })).toEqual({ ok: false, errors: { closesOn: "Pick a day." } });
  });

  it("reports every problem at once, whatever it's sent", () => {
    const result = check({ price: "forty", howToPay: "", minAge: "", spots: "none" });
    expect(result.ok === false && Object.keys(result.errors).sort()).toEqual(["howToPay", "minAge", "price", "spots"]);
    expect(checkSettings(null, STARTS, 0).ok).toBe(false);
  });
});

describe("settingsValues", () => {
  it("starts a new event without sign-ups, for 15 and up", () => {
    expect(settingsValues(null)).toMatchObject({ isOpen: false, price: "", minAge: "15", spots: "" });
  });

  it("round-trips saved settings", () => {
    const result = check({});
    if (!result.ok) throw new Error("The camp's settings should pass.");
    expect(settingsValues(result.row)).toEqual(camp);
  });
});

describe("copySettings", () => {
  it("keeps everything but the last day, which went with the old dates", () => {
    expect(copySettings(camp)).toEqual({ ...camp, closesOn: "" });
  });
});

describe("signUpCost", () => {
  it.each([
    ["40", "$40"],
    ["12.50", "$12.50"],
    ["", "Free"],
  ])("shows a price of %j as %s", (price, cost) => {
    expect(signUpCost({ price })).toBe(cost);
  });
});

describe("isFree", () => {
  it("counts a way to pay as costing money, even before there's a price", () => {
    expect(isFree({ price_cents: null, how_to_pay: null })).toBe(true);
    expect(isFree({ price_cents: null, how_to_pay: "Pay the fake account." })).toBe(false);
    expect(isFree({ price_cents: 4000, how_to_pay: null })).toBe(false);
  });
});
