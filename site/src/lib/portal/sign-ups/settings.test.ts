import { describe, expect, it } from "vitest";
import { checkSettings, settingsValues, type SettingsValues } from "./settings";

// Thursday, February 18, 2027 at midnight in Los Angeles.
const STARTS = "2027-02-18T08:00:00Z";
const camp: SettingsValues = {
  isOpen: true,
  minAge: "15",
  spots: "40",
  closesOn: "2027-02-14",
  howToPay: "Pay the fake account.",
};
const check = (values: Partial<SettingsValues>, taken = 0) => checkSettings({ ...camp, ...values }, STARTS, taken);

describe("checkSettings", () => {
  it("turns the form into the columns to save", () => {
    expect(check({ spots: " 40 " })).toEqual({
      ok: true,
      row: {
        is_open: true,
        min_age: 15,
        spots: 40,
        closes_on: "2027-02-14",
        how_to_pay: "Pay the fake account.",
      },
    });
  });

  it("takes no last day, and no way to pay while sign-ups are closed", () => {
    expect(check({ isOpen: false, closesOn: "", howToPay: " " })).toMatchObject({
      ok: true,
      row: { is_open: false, closes_on: null, how_to_pay: null },
    });
  });

  it("needs to know how to pay before sign-ups open", () => {
    expect(check({ howToPay: "" })).toEqual({
      ok: false,
      errors: { howToPay: "Say how to pay before you open sign-ups." },
    });
  });

  it.each([
    ["", "Enter how many spots there are."],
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
    const result = checkSettings(null, STARTS, 0);
    expect(result.ok === false && Object.keys(result.errors).sort()).toEqual(["minAge", "spots"]);
  });
});

describe("settingsValues", () => {
  it("starts a new event closed, for 15 and up", () => {
    expect(settingsValues(null)).toMatchObject({ isOpen: false, minAge: "15", spots: "" });
  });

  it("round-trips saved settings", () => {
    const result = check({});
    if (!result.ok) throw new Error("The camp's settings should pass.");
    expect(settingsValues(result.row)).toEqual(camp);
  });
});
