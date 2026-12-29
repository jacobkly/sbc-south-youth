/**
 * The places on the public site a photo can go. A placed photo's row keeps
 * its spot's code name, the portal lists the spots by page, and each page
 * shows whatever photo holds its spot. Event covers are set by event
 * instead. Renaming a spot drops its photo off the site, so names stay.
 */

export type PhotoSpotInfo = {
  /** The code name in site.photos.spot. */
  spot: string;
  /** The page the portal lists it under, as the site names it. */
  page: string;
  /** What it is on that page. */
  label: string;
  /** For the badge on its photo in the library. */
  short: string;
};

// In the order the site's nav goes, so each page's spots stay together.
export const PHOTO_SPOTS = [
  { spot: "home-hero", page: "Home", label: "Top of the page", short: "Home" },
  { spot: "sunday-service", page: "Home", label: "Sunday church", short: "Sunday church" },
  { spot: "home-end", page: "Home", label: "Bottom of the page", short: "Home" },
  { spot: "weekly-youth", page: "Plan a Visit", label: "Friday youth", short: "Friday youth" },
  { spot: "events-top", page: "Events", label: "Top of the page", short: "Events" },
  { spot: "about-top", page: "About", label: "Top of the page", short: "About" },
  { spot: "parents-photos", page: "Parents", label: "Top of the page", short: "Parents" },
  { spot: "youth-cafe", page: "Get Involved", label: "The Youth Cafe", short: "Youth Cafe" },
] as const satisfies readonly PhotoSpotInfo[];

export type PhotoSpot = (typeof PHOTO_SPOTS)[number]["spot"];

const SPOTS = new Map<string, PhotoSpotInfo>(PHOTO_SPOTS.map((info) => [info.spot, info]));

export function isPhotoSpot(value: unknown): value is PhotoSpot {
  return typeof value === "string" && SPOTS.has(value);
}

export function spotInfo(spot: PhotoSpot): PhotoSpotInfo {
  return SPOTS.get(spot)!;
}

/** The spots grouped by page, in the site's order. */
export function spotsByPage(): [page: string, spots: PhotoSpotInfo[]][] {
  const pages = new Map<string, PhotoSpotInfo[]>();
  for (const info of PHOTO_SPOTS) pages.set(info.page, [...(pages.get(info.page) ?? []), info]);
  return [...pages];
}
