import { describe, expect, it } from "vitest";
import { tuckBar } from "./scroll-bar";

const BAR = 64;
const MAX = 2000;

/** Scrolls through these spots in order and says whether the bar ends up tucked away. */
function after(...spots: number[]): boolean {
  return spots.reduce((bar, y) => tuckBar(bar, { y, max: MAX }, BAR), { tucked: false, from: 0 }).tucked;
}

describe("tuckBar", () => {
  it("stays at the top of the page", () => {
    expect(after(0)).toBe(false);
    expect(after(20, 50)).toBe(false);
  });

  it("goes away scrolling down and comes back as soon as the page scrolls up", () => {
    expect(after(50, 200)).toBe(true);
    expect(after(50, 200, 900, 890)).toBe(false);
    expect(after(50, 200, 900, 890, 950)).toBe(true);
  });

  it("ignores tiny movements, but adds them up", () => {
    expect(after(200, 900, 898)).toBe(true);
    expect(after(200, 900, 898, 895)).toBe(false);
  });

  it("doesn't take an iPhone's bounce at either end for scrolling", () => {
    expect(after(200, MAX, MAX + 80, MAX + 10, MAX)).toBe(true);
    expect(after(200, -60, -10, 0)).toBe(false);
  });

  it("shows on a page too short to scroll", () => {
    expect(tuckBar({ tucked: true, from: 500 }, { y: 0, max: -20 }, BAR).tucked).toBe(false);
  });
});
