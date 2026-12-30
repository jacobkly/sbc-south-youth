import { describe, expect, it } from "vitest";
import { eventsText } from "./site";

describe("eventsText", () => {
  it("counts what's coming and what's a draft", () => {
    expect(eventsText({ coming: 4, drafts: 1 })).toBe("4 coming up, 1 draft");
    expect(eventsText({ coming: 0, drafts: 0 })).toBe("None coming up");
  });
});
