import { describe, expect, it } from "vitest";
import type { SiteEvent, WeeklyGathering } from "./content/types";
import { isIndexable } from "./indexing";
import { PAGE_PATHS, eventPaths, robotsFor, sitemapEntries } from "./seo";

describe("isIndexable", () => {
  it("keeps search engines out until it's turned on", () => {
    expect(isIndexable({})).toBe(false);
    expect(isIndexable({ VERCEL_ENV: "production" })).toBe(false);
    expect(isIndexable({ SITE_INDEXED: "false" })).toBe(false);
    expect(isIndexable({ SITE_INDEXED: "true" })).toBe(true);
  });
});

describe("robotsFor", () => {
  it("lets crawlers in while the site is hidden, so they see each page's noindex", () => {
    expect(robotsFor({})).toEqual({ rules: { userAgent: "*", allow: "/" } });
  });

  it("points to the sitemap once search is on", () => {
    expect(robotsFor({ SITE_INDEXED: "true" })).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://sbcsouthyouth.com/sitemap.xml",
    });
  });
});

describe("eventPaths", () => {
  const night = { slug: "weekly-hs" } as WeeklyGathering;
  const event = (slug: string, endsAt: string) => ({ slug, endsAt }) as SiteEvent;

  it("lists weekly nights and events that haven't ended", () => {
    const now = new Date("2026-10-01T12:00:00Z");
    const events = [event("past", "2026-09-30T12:00:00Z"), event("now", "2026-10-01T12:00:00Z"), event("soon", "2026-10-05T03:00:00Z")];
    expect(eventPaths([night], events, now)).toEqual(["/events/weekly-hs", "/events/soon"]);
  });
});

describe("sitemapEntries", () => {
  it("makes every path an absolute URL on the site", () => {
    expect(sitemapEntries(["/", "/visit"])).toEqual([
      { url: "https://sbcsouthyouth.com/" },
      { url: "https://sbcsouthyouth.com/visit" },
    ]);
  });

  it("lists every page once, home first", () => {
    expect(PAGE_PATHS[0]).toBe("/");
    expect(new Set(PAGE_PATHS).size).toBe(PAGE_PATHS.length);
    expect(PAGE_PATHS).toContain("/this-week");
  });
});
