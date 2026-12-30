import { describe, expect, it } from "vitest";
import { centsToInput, formatPrice, parseCents } from "./money";

describe("parseCents", () => {
  it.each([
    ["40", 4000],
    ["$40.00", 4000],
    ["1,234.5", 123450],
  ])("reads %j", (input, cents) => {
    expect(parseCents(input)).toBe(cents);
  });

  it.each(["", "0", "-5", "4.555", "forty"])("refuses %j", (input) => {
    expect(parseCents(input)).toBeNull();
  });
});

describe("a price in words and in a field", () => {
  it("leaves out empty cents", () => {
    expect([formatPrice(4000), formatPrice(4050)]).toEqual(["$40", "$40.50"]);
    expect([centsToInput(4000), centsToInput(4050)]).toEqual(["40", "40.50"]);
  });
});
