import { describe, expect, it } from "vitest";
import { addressFrom } from "./sender";

describe("addressFrom", () => {
  it("trusts Cloudflare's header over the ones a sender can make up", () => {
    const sent = new Headers({
      "cf-connecting-ip": "203.0.113.7",
      "x-real-ip": "198.51.100.1",
      "x-forwarded-for": "198.51.100.2, 203.0.113.7",
    });
    expect(addressFrom(sent)).toBe("203.0.113.7");
  });

  it("falls back to the usual proxy headers on a host without Cloudflare", () => {
    expect(addressFrom(new Headers({ "x-real-ip": " 203.0.113.7 ", "x-forwarded-for": "198.51.100.2" }))).toBe("203.0.113.7");
    expect(addressFrom(new Headers({ "x-forwarded-for": "203.0.113.7, 198.51.100.2" }))).toBe("203.0.113.7");
  });

  it("is null when nothing says", () => {
    expect(addressFrom(new Headers())).toBeNull();
    expect(addressFrom(new Headers({ "cf-connecting-ip": " " }))).toBeNull();
  });
});
