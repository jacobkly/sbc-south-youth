import { describe, expect, it } from "vitest";
import { countMatches, searchWords } from "./search";

describe("searchWords", () => {
  it("splits what's typed into words", () => {
    expect(searchWords("  Winter   camp ")).toEqual(["Winter", "camp"]);
    expect(searchWords("O'Neil-Smith")).toEqual(["O'Neil-Smith"]);
    expect(searchWords("   ")).toEqual([]);
  });

  it("drops characters that would change the filter or match everything", () => {
    expect(searchWords("%")).toEqual([]);
    expect(searchWords('a",id.neq.(1)')).toEqual(["a", "id", "neq", "1"]);
    expect(searchWords("50_%*\\")).toEqual(["50"]);
  });

  it("stops at five words", () => {
    expect(searchWords("a b c d e f g")).toHaveLength(5);
  });
});

describe("countMatches", () => {
  it("adds up every kind", () => {
    const person = { id: "1", name: "A" };
    expect(countMatches({ people: [person], events: [], signUps: [{ ...person, event: "Camp" }] })).toBe(2);
  });
});
