import { describe, expect, it } from "vitest";
import { type HeaderScroll, nextHeaderScroll } from "./header-bar";

const MAX = 2000;
const top: HeaderScroll = { bar: "top", y: 0 };

/** Where the header ends up after scrolling through each stop. */
function after(...stops: number[]) {
  return stops.reduce((last, y) => nextHeaderScroll(last, y, MAX), top).bar;
}

describe("nextHeaderScroll", () => {
  it("hides going down and comes back going up", () => {
    expect(after(300)).toBe("hidden");
    expect(after(300, 290)).toBe("shown");
    expect(after(300, 290, 310)).toBe("hidden");
  });

  it("clears at the top of the page", () => {
    expect(after(300, 100, 0)).toBe("top");
  });

  it("ignores a tiny move, but not a slow scroll", () => {
    expect(after(300, 298)).toBe("hidden");
    expect(after(300, 298, 296)).toBe("shown");
  });

  it("ignores the bounce at either end", () => {
    expect(after(-60, -20, 0)).toBe("top");
    expect(after(MAX, MAX + 80, MAX + 20, MAX)).toBe("hidden");
  });

  it("stays clear on a page too short to scroll", () => {
    expect(nextHeaderScroll(top, 40, 0).bar).toBe("top");
  });
});
