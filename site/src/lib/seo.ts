import type { MetadataRoute } from "next";
import { pages } from "@/content/pages";
import { site } from "@/content/site";
import type { SiteEvent, WeeklyGathering } from "./content/types";
import { isIndexable } from "./indexing";

/**
 * Crawling stays open either way. A crawler has to load a page to see its
 * noindex, and apps that show link previews obey robots.txt too.
 */
export function robotsFor(env: Record<string, string | undefined>): MetadataRoute.Robots {
  const rules = { userAgent: "*", allow: "/" };
  return isIndexable(env) ? { rules, sitemap: new URL("/sitemap.xml", site.url).toString() } : { rules };
}

/** Every page, home first. */
export const PAGE_PATHS = ["/", ...Object.values(pages).map((page) => page.path)];

/** Weekly nights and events that haven't ended. Past events keep their pages but leave the sitemap. */
export function eventPaths(schedule: WeeklyGathering[], events: SiteEvent[], now: Date): string[] {
  const upcoming = events.filter((event) => Date.parse(event.endsAt) > now.getTime());
  return [...schedule, ...upcoming].map((entry) => `/events/${entry.slug}`);
}

export function sitemapEntries(paths: string[]): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: new URL(path, site.url).toString() }));
}
