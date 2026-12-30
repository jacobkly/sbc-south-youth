import { describe, expect, it } from "vitest";
import { withNightsOff } from "./nights-off";

const youth = { title: "Youth", weekday: 5 };

describe("withNightsOff", () => {
  it("gives a weekly night the dates it's off", () => {
    expect(withNightsOff(youth, ["2027-01-01", "2027-02-19"])).toEqual({ ...youth, skips: ["2027-01-01", "2027-02-19"] });
  });

  it("leaves out dates on another day of the week", () => {
    expect(withNightsOff(youth, ["2027-01-02"])).toEqual(youth);
  });
});
