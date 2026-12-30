import { describe, expect, it } from "vitest";
import { eventsText, postsText } from "./site";

describe("postsText", () => {
  it("lists only the kinds there are", () => {
    expect(postsText({ live: 1, scheduled: 0, drafts: 2 })).toBe("1 up now, 2 drafts");
    expect(postsText({ live: 0, scheduled: 3, drafts: 1 })).toBe("3 scheduled, 1 draft");
  });

  it("says when there are none", () => {
    expect(postsText({ live: 0, scheduled: 0, drafts: 0 })).toBe("None up right now");
  });
});

describe("eventsText", () => {
  it("counts what's coming and what's a draft", () => {
    expect(eventsText({ coming: 4, drafts: 1 })).toBe("4 coming up, 1 draft");
    expect(eventsText({ coming: 0, drafts: 0 })).toBe("None coming up");
  });
});
