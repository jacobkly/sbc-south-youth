import { describe, expect, it } from "vitest";
import { when } from "./when";

// Wednesday, January 6, 2027, 10 AM in Los Angeles.
const NOW = new Date("2027-01-06T18:00:00Z");

describe("when", () => {
  it("names today, tomorrow, and yesterday", () => {
    expect(when("2027-01-07T00:10:00Z", NOW)).toBe("today at 4:10 PM");
    expect(when("2027-01-07T17:00:00Z", NOW)).toBe("tomorrow at 9:00 AM");
    expect(when("2027-01-05T17:00:00Z", NOW)).toBe("yesterday at 9:00 AM");
  });

  it("goes by the Los Angeles day, not the UTC one", () => {
    expect(when("2027-01-07T07:30:00Z", NOW)).toBe("today at 11:30 PM");
  });

  it("gives the date for any other day", () => {
    expect(when("2027-01-09T03:00:00Z", NOW)).toMatch(/^Fri.*Jan 8.* at 7:00 PM$/);
  });
});
