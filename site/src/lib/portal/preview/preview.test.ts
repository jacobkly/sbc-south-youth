import { describe, expect, it } from "vitest";
import type { Photo, SiteEvent } from "@/lib/content/types";
import type { EventValues } from "@/lib/portal/events/schema";
import { previewEvent, readPreviewRequest } from "./preview";

const files = "https://example.supabase.co/storage/v1/object/public/site-photos/00000000-0000-4000-8000-0000000f0002";
const photo: Photo = {
  src: `${files}/lg.jpg`,
  srcSet: `${files}/sm.jpg 480w, ${files}/lg.jpg 1200w`,
  alt: "Cabins by a lake",
};

const photoId = "00000000-0000-4000-8000-0000000f0002";

const retreat = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "fall-retreat",
  title: "Fall Retreat",
  photo,
} as SiteEvent;

const event: EventValues = {
  title: "Fall Retreat",
  summary: "Three days away.",
  body: "Bring a sleeping bag.\n\nWe leave from the church.",
  allDay: false,
  startDate: "2026-10-16",
  startTime: "17:00",
  endDate: "2026-10-18",
  endTime: "12:00",
  locationName: "Camp Example",
  address: "1 Camp Road, Example, WA",
  costNote: "$40",
  featured: true,
};

describe("previewEvent", () => {
  it("shows the event the way the site will", () => {
    const result = previewEvent(event, { id: null, slug: null });
    expect(result).toMatchObject({
      ok: true,
      event: {
        slug: "fall-retreat",
        title: "Fall Retreat",
        summary: "Three days away.",
        description: "Bring a sleeping bag.\n\nWe leave from the church.",
        startsAt: "2026-10-17T00:00:00.000Z",
        endsAt: "2026-10-18T19:00:00.000Z",
        allDay: false,
        locationName: "Camp Example",
        locationAddress: "1 Camp Road, Example, WA",
        costNote: "$40",
        featured: true,
      },
    });
    expect(result.ok && result.event.cancelled).toBeUndefined();
  });

  it("keeps a published event's page where it is", () => {
    const result = previewEvent({ ...event, title: "Fall Retreat 2026" }, { id: retreat.id, slug: "fall-retreat" });
    expect(result.ok && result.event.slug).toBe("fall-retreat");
    expect(result.ok && result.event.id).toBe(retreat.id);
  });

  it("shows the photo it's given", () => {
    const result = previewEvent(event, { id: retreat.id, slug: "fall-retreat", photo });
    expect(result.ok && result.event.photo).toEqual(photo);
  });

  it("leaves out blank details, like saving does", () => {
    const result = previewEvent({ ...event, summary: " ", costNote: "", address: "" }, { id: null, slug: null });
    expect(result.ok && result.event).not.toHaveProperty("summary");
    expect(result.ok && result.event).not.toHaveProperty("costNote");
    expect(result.ok && result.event).not.toHaveProperty("locationAddress");
  });

  it("stands in a title until there is one", () => {
    const result = previewEvent({ ...event, title: "" }, { id: null, slug: null });
    expect(result.ok && result.event.title).toBe("Untitled event");
    expect(result.ok && result.event.slug).toBe("untitled-event");
  });

  it("shows one that's already over, so a past event can be looked at too", () => {
    const result = previewEvent({ ...event, startDate: "2020-01-03", endDate: "2020-01-03", endTime: "21:00" }, {
      id: null,
      slug: null,
    });
    expect(result.ok).toBe(true);
  });

  it("says what's missing before it can show the event", () => {
    expect(previewEvent({ ...event, startDate: "" }, { id: null, slug: null })).toEqual({
      ok: false,
      problem: "Pick the day it starts.",
    });
    expect(previewEvent({ ...event, endTime: "16:00", endDate: "2026-10-16" }, { id: null, slug: null })).toEqual({
      ok: false,
      problem: "Pick an end after the start.",
    });
  });
});

describe("readPreviewRequest", () => {
  const request = { kind: "event", values: event, id: retreat.id, slug: "beach-day", photoId };

  it("takes an event's values, id, slug, and photo", () => {
    expect(readPreviewRequest(request)).toEqual(request);
  });

  it("takes a new event, which has none of those yet", () => {
    expect(readPreviewRequest({ kind: "event", values: event, id: null, slug: null })).toEqual({
      kind: "event",
      values: event,
      id: null,
      slug: null,
      photoId: null,
    });
  });

  it("drops anything extra", () => {
    expect(readPreviewRequest({ ...request, values: { ...event, status: "published" }, extra: 1 })).toEqual(request);
  });

  it("refuses anything that isn't an editor's values", () => {
    expect(readPreviewRequest(null)).toBeNull();
    expect(readPreviewRequest("event")).toBeNull();
    expect(readPreviewRequest({ ...request, kind: "photo" })).toBeNull();
    expect(readPreviewRequest({ ...request, values: null })).toBeNull();
    expect(readPreviewRequest({ ...request, id: 7 })).toBeNull();
    expect(readPreviewRequest({ ...request, photoId: "f0002" })).toBeNull();
    expect(readPreviewRequest({ ...request, values: { ...event, endTime: undefined } })).toBeNull();
    expect(readPreviewRequest({ ...request, values: { ...event, allDay: "yes" } })).toBeNull();
  });
});
