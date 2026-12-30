import { describe, expect, it } from "vitest";
import { homeSpotNote } from "./home-spot";

const camp = { id: "camp", title: "Test Camp", starts_at: "2027-02-19T23:00:00+00:00" };
const summer = { id: "summer", title: "Test Summer Trip", starts_at: "2027-07-10T17:00:00+00:00" };

describe("homeSpotNote", () => {
  it("says the spot is open when nothing else is featured", () => {
    expect(homeSpotNote({ featured: false, startsAt: null, others: [] })).toMatch(/is open/);
    expect(homeSpotNote({ featured: true, startsAt: null, others: [] })).toBe("It gets the big spot on Home.");
  });

  it("names the event it would take the spot from, the soonest one", () => {
    const note = homeSpotNote({ featured: true, startsAt: "2027-01-15T03:00:00.000Z", others: [summer, camp] });
    expect(note).toBe("It gets the big spot on Home, ahead of Test Camp.");
  });

  it("says when another one comes first", () => {
    const note = homeSpotNote({ featured: true, startsAt: "2027-03-01T03:00:00.000Z", others: [summer, camp] });
    expect(note).toBe("Test Camp comes first, so it has the big spot on Home until it's over.");
  });

  it("waits for a day before saying who goes first", () => {
    expect(homeSpotNote({ featured: true, startsAt: null, others: [camp] })).toMatch(/Test Camp has it now/);
  });
});
