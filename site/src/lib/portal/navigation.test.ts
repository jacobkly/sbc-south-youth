import { describe, expect, it } from "vitest";
import { findBackTarget, pageLabel } from "./navigation";

const APP = "https://portal.example.test";
const ID = "0b7f7c1e-4f5e-4f3a-9a7e-1f2d3c4b5a69";

describe("findBackTarget", () => {
  it("goes one step back to the page before", () => {
    expect(findBackTarget([`${APP}/`, `${APP}/messages/${ID}`], 1)).toEqual({ steps: 1, href: "/" });
  });

  it("keeps the query, so a list comes back with the same filters", () => {
    const urls = [`${APP}/messages?show=done`, `${APP}/messages/${ID}`];
    expect(findBackTarget(urls, 1)).toEqual({ steps: 1, href: "/messages?show=done" });
  });

  it("skips earlier copies of this page, like the one saving an edit leaves", () => {
    const urls = [`${APP}/events`, `${APP}/events/${ID}`, `${APP}/events/${ID}`];
    expect(findBackTarget(urls, 2)).toEqual({ steps: 2, href: "/events" });
  });

  it("uses the current entry, not the newest, after going back", () => {
    const urls = [`${APP}/people`, `${APP}/people/${ID}`, `${APP}/activity`];
    expect(findBackTarget(urls, 1)).toEqual({ steps: 1, href: "/people" });
  });

  it("has nothing to go back to when the page was opened first", () => {
    expect(findBackTarget([`${APP}/events/${ID}`], 0)).toBeNull();
    expect(findBackTarget([`${APP}/events/${ID}`, `${APP}/events/${ID}`], 1)).toBeNull();
  });

  it("won't go back to sign-in or a page that isn't in the portal", () => {
    expect(findBackTarget([`${APP}/`, `${APP}/login?next=%2Fevents`, `${APP}/events/new`], 2)).toBeNull();
    expect(findBackTarget([`${APP}/start`, `${APP}/events/new`], 1)).toBeNull();
    expect(findBackTarget([`${APP}/eventsx`, `${APP}/events/new`], 1)).toBeNull();
  });

  it("stops at an entry without a URL", () => {
    expect(findBackTarget([`${APP}/`, null, `${APP}/events/new`], 2)).toBeNull();
    expect(findBackTarget([`${APP}/`, null], 1)).toBeNull();
  });
});

describe("pageLabel", () => {
  it("names the sections", () => {
    expect(pageLabel("/")).toBe("Home");
    expect(pageLabel("/events")).toBe("Events");
    expect(pageLabel("/forms")).toBe("Forms");
    expect(pageLabel("/system")).toBe("System");
    expect(pageLabel("/system/email")).toBe("Email");
    expect(pageLabel("/account")).toBe("Account");
  });

  it("names one record, and the pages that add one", () => {
    expect(pageLabel("/events/new")).toBe("New event");
    expect(pageLabel(`/events/${ID}`)).toBe("Event");
    expect(pageLabel(`/messages/${ID}`)).toBe("Message");
    expect(pageLabel("/people/invite")).toBe("Invite");
    expect(pageLabel(`/people/${ID}`)).toBe("Person");
    expect(pageLabel(`/forms/${ID}`)).toBe("Forms");
    expect(pageLabel(`/forms/${ID}/settings`)).toBe("Sign-up settings");
    expect(pageLabel(`/forms/person/${ID}`)).toBe("Sign-up");
    expect(pageLabel(`/forms/person/${ID}/edit`)).toBe("Edit answers");
    expect(pageLabel(`/forms/${ID}/add`)).toBe("Add someone");
    expect(pageLabel(`/forms/${ID}/print`)).toBe("Print list");
  });

  it("falls back to Back", () => {
    expect(pageLabel("/login")).toBe("Back");
    expect(pageLabel("/somewhere/else")).toBe("Back");
  });
});
