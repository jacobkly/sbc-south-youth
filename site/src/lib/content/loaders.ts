import { cacheLife, cacheTag } from "next/cache";
import { gatherings } from "@/content/schedule";
import { type SignUps, signUpsByEvent } from "@/lib/sign-ups/sign-ups";
import { publicEvents, publicNightsOff, publicPhotos, publicPosts, publicSignUps } from "@/lib/supabase/admin";
import { supabaseEnv } from "@/lib/supabase/env";
import { withNightsOff } from "./nights-off";
import { placedPhotos, type PlacedPhotos } from "./photos";
import { readOrNothing } from "./read";
import { announcementFromRow, eventFromRow } from "./rows";
import type { Announcement, SiteEvent, WeeklyGathering } from "./types";

/**
 * The one door pages use to get the schedule, events, heads-ups, and
 * photos. The weekly nights live in code. The dates they're off, events,
 * heads-ups, and photos come from the database through `site.public_*()`,
 * cached with the feed and tagged so a portal change can refresh them
 * right away.
 */

/**
 * The photos placed on the site, by spot, by event, and by heads-up. An
 * event's cover shows only once the event is published, and a heads-up's
 * only while it's published, so they refresh with the events and heads-ups
 * too.
 */
export async function getPhotos(): Promise<PlacedPhotos> {
  "use cache";
  cacheTag("photos", "events", "posts");
  const rows = await readOrNothing("photos", publicPhotos);
  if (!rows) {
    // Nothing, after a failed read, is tried again sooner.
    cacheLife("minutes");
    return { spots: {}, covers: {}, posts: {} };
  }
  cacheLife("feed");
  return placedPhotos(rows, supabaseEnv().url);
}

/** The dates with no youth. */
async function getNightsOff(): Promise<string[]> {
  "use cache";
  cacheTag("events");
  const nights = await readOrNothing("nights off", publicNightsOff);
  if (!nights) {
    cacheLife("minutes");
    return [];
  }
  cacheLife("feed");
  return nights;
}

/** The weekly nights, in week order starting Sunday, with their photos and the dates they're off. */
export async function getSchedule(): Promise<WeeklyGathering[]> {
  const [{ spots }, nightsOff] = await Promise.all([getPhotos(), getNightsOff()]);
  return [...gatherings]
    .sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime))
    .map((gathering) => withNightsOff(withSpotPhoto(gathering, spots), nightsOff));
}

/** The item with its spot's photo, or without a photo while the spot is empty. */
function withSpotPhoto(item: WeeklyGathering, spots: PlacedPhotos["spots"]): WeeklyGathering {
  const photo = item.spot && spots[item.spot];
  return photo ? { ...item, photo } : item;
}

/** Every published or cancelled event, past and future, soonest first. */
export async function getEvents(): Promise<SiteEvent[]> {
  "use cache";
  cacheTag("events", "photos");
  const [rows, { covers }] = await Promise.all([readOrNothing("events", publicEvents), getPhotos()]);
  if (!rows) {
    cacheLife("minutes");
    return [];
  }
  cacheLife("feed");
  return rows.map((row) => eventFromRow(row, covers[row.id]));
}

/** Which events take sign-ups, by event id. */
export async function getSignUps(): Promise<Record<string, SignUps>> {
  "use cache";
  cacheTag("events");
  const rows = await readOrNothing("sign-ups", publicSignUps);
  if (!rows) {
    cacheLife("minutes");
    return {};
  }
  cacheLife("feed");
  return signUpsByEvent(rows);
}

/** What an `/events/[slug]` page shows: a one-off event or a weekly night. */
export type EventPageContent = { kind: "event"; event: SiteEvent } | { kind: "gathering"; gathering: WeeklyGathering };

/** The event or weekly night with this slug, or null. */
export async function getBySlug(slug: string): Promise<EventPageContent | null> {
  const [gatherings, events] = await Promise.all([getSchedule(), getEvents()]);
  const gathering = gatherings.find((entry) => entry.slug === slug);
  if (gathering) return { kind: "gathering", gathering };
  const event = events.find((entry) => entry.slug === slug);
  return event ? { kind: "event", event } : null;
}

/** Every slug with an `/events/[slug]` page, weekly nights first. */
export async function getEventSlugs(): Promise<string[]> {
  const [gatherings, events] = await Promise.all([getSchedule(), getEvents()]);
  return [...gatherings, ...events].map((entry) => entry.slug);
}

/**
 * The heads-ups showing now, pinned first, with their own photos. One
 * without a photo that links to an event borrows the event's, so they
 * refresh with the events and photos too.
 */
export async function getAnnouncements(): Promise<Announcement[]> {
  "use cache";
  cacheTag("posts", "events", "photos");
  const [rows, events, { posts }] = await Promise.all([
    readOrNothing("heads-ups", publicPosts),
    getEvents(),
    getPhotos(),
  ]);
  if (!rows) {
    cacheLife("minutes");
    return [];
  }
  cacheLife("feed");
  return rows.map((row) => announcementFromRow(row, events, posts[row.id]));
}
