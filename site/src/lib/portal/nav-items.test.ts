import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  allowedFor,
  ATTENDANCE,
  besideOnPhones,
  EMAIL,
  HOME,
  isActive,
  isActiveOnPhones,
  MAIN_ITEMS,
  MESSAGES,
  navFor,
  PEOPLE,
  PHOTOS,
  POSTS,
  SETTINGS,
  SIGN_UPS,
  type NavItem,
} from "./nav-items";
import type { AppRole } from "./roles";

const EVERY_ITEM = [...MAIN_ITEMS, SETTINGS, ACCOUNT];
const labels = (items: NavItem[]) => items.map((item) => item.label);

describe("allowedFor", () => {
  it("shows an owner every item", () => {
    expect(EVERY_ITEM.filter(allowedFor(["owner"]))).toEqual(EVERY_ITEM);
  });

  it("shows a site editor the site's content, but not messages or owner tools", () => {
    expect(labels(EVERY_ITEM.filter(allowedFor(["site_editor"])))).toEqual([
      "Home",
      "Posts",
      "Photos",
      "Activity",
      "Settings",
      "Account",
    ]);
  });

  it("shows the messages role only messages, past Home, Settings, and Account", () => {
    expect(labels(EVERY_ITEM.filter(allowedFor(["site_messages"])))).toEqual([
      "Home",
      "Messages",
      "Activity",
      "Settings",
      "Account",
    ]);
  });

  it("adds up the items of stacked roles", () => {
    expect(labels(EVERY_ITEM.filter(allowedFor(["site_editor", "site_messages"])))).toEqual([
      "Home",
      "Posts",
      "Photos",
      "Messages",
      "Activity",
      "Settings",
      "Account",
    ]);
  });

  it("shows a finance viewer Home, Attendance, Activity, Settings, and Account", () => {
    expect(labels(EVERY_ITEM.filter(allowedFor(["finance_viewer"])))).toEqual([
      "Home",
      "Attendance",
      "Activity",
      "Settings",
      "Account",
    ]);
  });

  it("shows the Attendance role only Attendance, past Home, Settings, and Account", () => {
    expect(labels(EVERY_ITEM.filter(allowedFor(["attendance"])))).toEqual([
      "Home",
      "Attendance",
      "Settings",
      "Account",
    ]);
  });
});

describe("isActive", () => {
  it("matches Home only on the home page", () => {
    expect(isActive("/", HOME)).toBe(true);
    expect(isActive("/account", HOME)).toBe(false);
  });

  it("matches a section and the pages inside it", () => {
    expect(isActive("/people", PEOPLE)).toBe(true);
    expect(isActive("/people/123", PEOPLE)).toBe(true);
  });

  it("lights up Posts for events too, since they live under it", () => {
    expect(isActive("/events", POSTS)).toBe(true);
    expect(isActive("/events/123", POSTS)).toBe(true);
    expect(isActive("/eventsx", POSTS)).toBe(false);
  });

  it("doesn't match a section that only starts with the same letters", () => {
    expect(isActive("/peoplex", PEOPLE)).toBe(false);
  });
});

/** The phone's tab bar as it reads, with + for the plus. */
function tabBar(...roles: AppRole[]): string[] {
  const { tabs, add } = navFor(roles);
  return [...labels(tabs.left), ...(add.length > 0 ? ["+"] : []), ...labels(tabs.right)];
}

describe("navFor", () => {
  it("gives an owner four tabs around the plus, and Activity up top", () => {
    const nav = navFor(["owner"]);
    expect(tabBar("owner")).toEqual(["Home", "Posts", "+", "Messages", "Sign-ups"]);
    expect(labels(nav.add)).toEqual(["Heads-up", "Event", "Photo", "Headcount", "Person"]);
    expect(labels(nav.shortcuts)).toEqual(["Activity"]);
    expect(labels(nav.phoneMenu)).toEqual(["People"]);
    expect(labels(nav.menu)).toEqual(["Account", "Settings"]);
  });

  it("gives a site editor a tab on each side of the plus", () => {
    expect(tabBar("site_editor")).toEqual(["Home", "+", "Posts"]);
    expect(labels(navFor(["site_editor"]).add)).toEqual(["Heads-up", "Event", "Photo"]);
  });

  it("gives people who add nothing just their tabs", () => {
    expect(tabBar("site_messages")).toEqual(["Home", "Messages"]);
    expect(tabBar("finance_viewer")).toEqual(["Home", "Attendance"]);
  });

  it("opens the Attendance role on its one screen, with nothing to move between", () => {
    const nav = navFor(["attendance"]);
    expect(nav.home).toBe(ATTENDANCE);
    expect(nav.main).toEqual([ATTENDANCE]);
    expect(tabBar("attendance")).toEqual([]);
    expect(navFor(["attendance", "finance_requester"]).home).toBe(ATTENDANCE);
  });

  it("fills in as roles stack, always even around the plus", () => {
    expect(tabBar("site_editor", "site_messages")).toEqual(["Home", "Posts", "+", "Messages", "Photos"]);
    expect(tabBar("site_editor", "attendance")).toEqual(["Home", "Posts", "+", "Attendance", "Photos"]);
    expect(tabBar("site_messages", "attendance")).toEqual(["Home", "Messages", "Attendance"]);
    expect(labels(navFor(["site_editor", "attendance"]).add)).toContain("Headcount");
  });

  it("leaves every section within reach on a phone, whatever the roles", () => {
    const single: AppRole[] = ["owner", "finance_viewer", "site_editor", "site_messages", "attendance"];
    const sets = [...single.map((role) => [role]), ...single.flatMap((a) => single.map((b) => [a, b])), single];
    for (const roles of sets) {
      const nav = navFor(roles);
      const shown = [...nav.tabs.left, ...nav.tabs.right, ...nav.shortcuts, ...nav.phoneMenu, nav.home];
      const beside = shown.map((item) => besideOnPhones(nav, item));
      for (const item of nav.main) expect([...shown, ...beside], `${roles}: ${item.label}`).toContain(item);
    }
  });
});

describe("besideOnPhones", () => {
  it("puts sections without a tab beside the one they go with", () => {
    const owner = navFor(["owner"]);
    expect(besideOnPhones(owner, HOME)).toBe(ATTENDANCE);
    expect(besideOnPhones(owner, ATTENDANCE)).toBe(HOME);
    expect(besideOnPhones(owner, POSTS)).toBe(PHOTOS);
    expect(besideOnPhones(owner, PEOPLE)).toBe(EMAIL);
    expect(besideOnPhones(owner, MESSAGES)).toBeNull();
  });

  it("leaves out one that has its own tab, or that the person can't open", () => {
    expect(besideOnPhones(navFor(["finance_viewer"]), HOME)).toBeNull();
    expect(besideOnPhones(navFor(["site_editor", "site_messages"]), POSTS)).toBeNull();
    expect(besideOnPhones(navFor(["site_messages"]), HOME)).toBeNull();
  });
});

describe("isActiveOnPhones", () => {
  it("lights a tab for the section beside it", () => {
    const owner = navFor(["owner"]);
    expect(isActiveOnPhones("/photos", owner, POSTS)).toBe(true);
    expect(isActiveOnPhones("/attendance", owner, HOME)).toBe(true);
    expect(isActiveOnPhones("/email", owner, PEOPLE)).toBe(true);
    expect(isActiveOnPhones("/messages", owner, HOME)).toBe(false);
  });
});

describe("MAIN_ITEMS", () => {
  it("lists every section an owner sees, in order", () => {
    expect(labels(MAIN_ITEMS.filter(allowedFor(["owner"])))).toEqual([
      "Home",
      "Posts",
      "Photos",
      "Attendance",
      "Messages",
      "Sign-ups",
      "Email",
      "People",
      "Activity",
    ]);
  });

  it("has Activity for anyone whose roles show some", () => {
    expect(labels(MAIN_ITEMS.filter(allowedFor(["site_editor"])))).toEqual(["Home", "Posts", "Photos", "Activity"]);
    expect(labels(MAIN_ITEMS.filter(allowedFor(["finance_viewer"])))).toEqual(["Home", "Attendance", "Activity"]);
  });

  it("has Posts for site editors and owners", () => {
    expect(MAIN_ITEMS.filter(allowedFor(["site_editor"]))).toContain(POSTS);
    expect(MAIN_ITEMS.filter(allowedFor(["finance_viewer", "site_messages"]))).not.toContain(POSTS);
  });

  it("has Photos for site editors and owners", () => {
    expect(MAIN_ITEMS.filter(allowedFor(["site_editor"]))).toContain(PHOTOS);
    expect(MAIN_ITEMS.filter(allowedFor(["owner"]))).toContain(PHOTOS);
    expect(MAIN_ITEMS.filter(allowedFor(["finance_viewer", "site_messages"]))).not.toContain(PHOTOS);
  });

  it("has Messages for the Messages role and owners, and not for site editors without it", () => {
    expect(labels(MAIN_ITEMS.filter(allowedFor(["site_messages"])))).toEqual(["Home", "Messages", "Activity"]);
    expect(MAIN_ITEMS.filter(allowedFor(["owner"]))).toContain(MESSAGES);
    expect(MAIN_ITEMS.filter(allowedFor(["site_editor", "finance_viewer"]))).not.toContain(MESSAGES);
  });

  it("has Attendance for the Attendance role, finance viewers, and owners", () => {
    expect(MAIN_ITEMS.filter(allowedFor(["attendance"]))).toContain(ATTENDANCE);
    expect(MAIN_ITEMS.filter(allowedFor(["finance_viewer"]))).toContain(ATTENDANCE);
    expect(MAIN_ITEMS.filter(allowedFor(["owner"]))).toContain(ATTENDANCE);
    expect(MAIN_ITEMS.filter(allowedFor(["site_editor", "site_messages"]))).not.toContain(ATTENDANCE);
  });

  it("has People for owners only", () => {
    expect(MAIN_ITEMS.filter(allowedFor(["owner"]))).toContain(PEOPLE);
    expect(
      MAIN_ITEMS.filter(allowedFor(["finance_viewer", "site_editor", "site_messages", "attendance"])),
    ).not.toContain(PEOPLE);
  });

  it("has Sign-ups for owners only, since they hold students' phone numbers", () => {
    expect(MAIN_ITEMS.filter(allowedFor(["owner"]))).toContain(SIGN_UPS);
    expect(
      MAIN_ITEMS.filter(allowedFor(["finance_viewer", "site_editor", "site_messages", "attendance"])),
    ).not.toContain(SIGN_UPS);
  });

  it("has Email for owners only", () => {
    expect(MAIN_ITEMS.filter(allowedFor(["owner"]))).toContain(EMAIL);
    expect(
      MAIN_ITEMS.filter(allowedFor(["finance_viewer", "site_editor", "site_messages", "attendance"])),
    ).not.toContain(EMAIL);
  });
});
