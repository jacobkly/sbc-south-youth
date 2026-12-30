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
    const urls = [`${APP}/posts`, `${APP}/posts/${ID}`, `${APP}/posts/${ID}`];
    expect(findBackTarget(urls, 2)).toEqual({ steps: 2, href: "/posts" });
  });

  it("uses the current entry, not the newest, after going back", () => {
    const urls = [`${APP}/people`, `${APP}/people/${ID}`, `${APP}/activity`];
    expect(findBackTarget(urls, 1)).toEqual({ steps: 1, href: "/people" });
  });

  it("has nothing to go back to when the page was opened first", () => {
    expect(findBackTarget([`${APP}/posts/${ID}`], 0)).toBeNull();
    expect(findBackTarget([`${APP}/posts/${ID}`, `${APP}/posts/${ID}`], 1)).toBeNull();
  });

  it("won't go back to sign-in or a page that isn't in the portal", () => {
    expect(findBackTarget([`${APP}/`, `${APP}/login?next=%2Fposts`, `${APP}/posts/new`], 2)).toBeNull();
    expect(findBackTarget([`${APP}/start`, `${APP}/posts/new`], 1)).toBeNull();
    expect(findBackTarget([`${APP}/postsx`, `${APP}/posts/new`], 1)).toBeNull();
  });

  it("stops at an entry without a URL", () => {
    expect(findBackTarget([`${APP}/`, null, `${APP}/posts/new`], 2)).toBeNull();
    expect(findBackTarget([`${APP}/`, null], 1)).toBeNull();
  });
});

describe("pageLabel", () => {
  it("names the sections", () => {
    expect(pageLabel("/")).toBe("Home");
    expect(pageLabel("/posts")).toBe("Posts");
    expect(pageLabel("/sign-ups")).toBe("Sign-ups");
    expect(pageLabel("/account")).toBe("Account");
  });

  it("names one record, and the pages that add one", () => {
    expect(pageLabel("/posts/new")).toBe("New heads-up");
    expect(pageLabel(`/posts/${ID}`)).toBe("Heads-up");
    expect(pageLabel(`/messages/${ID}`)).toBe("Message");
    expect(pageLabel("/people/invite")).toBe("Invite");
    expect(pageLabel(`/people/${ID}`)).toBe("Person");
    expect(pageLabel(`/sign-ups/${ID}`)).toBe("Sign-ups");
    expect(pageLabel(`/sign-ups/${ID}/settings`)).toBe("Sign-up settings");
    expect(pageLabel(`/sign-ups/person/${ID}`)).toBe("Sign-up");
  });

  it("falls back to Back", () => {
    expect(pageLabel("/login")).toBe("Back");
    expect(pageLabel("/somewhere/else")).toBe("Back");
  });
});
