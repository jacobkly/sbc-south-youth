import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  ACTIVITY,
  allowedFor,
  ATTENDANCE,
  besideOnPhones,
  EVENTS,
  findPlaces,
  FORMS,
  HOME,
  isActive,
  isActiveOnPhones,
  MAIN_ITEMS,
  MESSAGES,
  navFor,
  PEOPLE,
  sectionsWith,
  SETTINGS,
  SYSTEM,
  type NavItem,
} from "./nav-items";
import type { AppRole } from "./roles";

const WITH_MESSAGES = sectionsWith(true);
const labels = (items: NavItem[]) => items.map((item) => item.label);
const sections = (...roles: AppRole[]) => labels(WITH_MESSAGES.filter(allowedFor(roles)));

describe("allowedFor", () => {
  it("shows an owner every section, and each role only its own", () => {
    expect(sections("owner")).toEqual([
      "Home",
      "Events",
      "Forms",
      "Attendance",
      "Messages",
      "People",
      "Activity",
      "System",
    ]);
    expect(sections("site_editor")).toEqual(["Home", "Events", "Activity"]);
    expect(sections("site_messages")).toEqual(["Home", "Messages", "Activity"]);
    expect(sections("finance_viewer")).toEqual(["Home", "Attendance", "Activity"]);
    expect(sections("attendance")).toEqual(["Home", "Attendance"]);
  });

  it("adds up the sections of stacked roles", () => {
    expect(sections("site_editor", "attendance")).toEqual(["Home", "Events", "Attendance", "Activity"]);
  });

  it("keeps Forms, People, and System for owners, since they hold students' names and everyone's access", () => {
    const everyoneElse = allowedFor(["finance_viewer", "site_editor", "site_messages", "attendance"]);
    for (const item of [FORMS, PEOPLE, SYSTEM]) expect(everyoneElse(item), item.label).toBe(false);
  });
});

describe("sectionsWith", () => {
  it("leaves Messages out while the site has no form that sends one", () => {
    expect(sectionsWith(false)).not.toContain(MESSAGES);
    expect(sectionsWith(true)).toContain(MESSAGES);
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
    expect(isActive("/peoplex", PEOPLE)).toBe(false);
  });

  it("lights up Events for the calendar too, since it lives under it", () => {
    expect(isActive("/calendar", EVENTS)).toBe(true);
    expect(isActive("/calendarx", EVENTS)).toBe(false);
  });
});

/** The phone's tab bar as it reads, with + for the plus. */
function tabBar(roles: AppRole[], items: NavItem[] = sectionsWith(false)): string[] {
  const { tabs, add } = navFor(roles, items);
  return [...labels(tabs.left), ...(add.length > 0 ? ["+"] : []), ...labels(tabs.right)];
}

describe("navFor", () => {
  it("gives an owner four tabs around the plus, and the rest up top", () => {
    const nav = navFor(["owner"], sectionsWith(false));
    expect(tabBar(["owner"])).toEqual(["Home", "Events", "+", "Attendance", "People"]);
    expect(labels(nav.add)).toEqual(["Event", "Headcount", "Person"]);
    expect(labels(nav.shortcuts)).toEqual(["Activity"]);
    expect(labels(nav.phoneMenu)).toEqual(["System"]);
    expect(labels(nav.menu)).toEqual(["Account", "Settings"]);
  });

  it("keeps Messages in an owner's account menu on phones once the site has a form", () => {
    expect(labels(navFor(["owner"], WITH_MESSAGES).phoneMenu)).toEqual(["Messages", "System"]);
  });

  it("gives a site editor a tab on each side of the plus", () => {
    expect(tabBar(["site_editor"])).toEqual(["Home", "+", "Events"]);
    expect(labels(navFor(["site_editor"]).add)).toEqual(["Event"]);
    expect(navFor(["site_editor"]).shortcuts).toEqual([ACTIVITY]);
  });

  it("gives people who add nothing just their tabs, with Activity among them", () => {
    expect(tabBar(["site_messages"], WITH_MESSAGES)).toEqual(["Home", "Messages", "Activity"]);
    expect(tabBar(["finance_viewer"])).toEqual(["Home", "Attendance", "Activity"]);
    expect(navFor(["finance_viewer"]).shortcuts).toEqual([]);
  });

  it("opens the Attendance role on its one screen, with nothing to move between", () => {
    const nav = navFor(["attendance"]);
    expect(nav.home).toBe(ATTENDANCE);
    expect(nav.main).toEqual([ATTENDANCE]);
    expect(tabBar(["attendance"])).toEqual([]);
    expect(navFor(["attendance", "finance_requester"]).home).toBe(ATTENDANCE);
  });

  it("fills in as roles stack, always even around the plus", () => {
    expect(tabBar(["site_editor", "attendance"])).toEqual(["Home", "Events", "+", "Attendance", "Activity"]);
    expect(tabBar(["site_editor", "site_messages"], WITH_MESSAGES)).toEqual([
      "Home",
      "Events",
      "+",
      "Messages",
      "Activity",
    ]);
    expect(labels(navFor(["site_editor", "attendance"]).add)).toEqual(["Event", "Headcount"]);
  });

  it("leaves every section within reach on a phone exactly once, whatever the roles", () => {
    const single: AppRole[] = ["owner", "finance_viewer", "site_editor", "site_messages", "attendance"];
    const sets = [...single.map((role) => [role]), ...single.flatMap((a) => single.map((b) => [a, b])), single];
    for (const items of [WITH_MESSAGES, sectionsWith(false)]) {
      for (const roles of sets) {
        const nav = navFor(roles, items);
        const tabs = [...nav.tabs.left, ...nav.tabs.right];
        const beside = tabs.map((item) => besideOnPhones(nav, item)).filter((item) => item !== null);
        const shown = [...tabs, ...beside, ...nav.shortcuts, ...nav.phoneMenu];
        if (tabs.length === 0) shown.push(nav.home);
        expect(labels(shown).sort(), roles.join(" + ")).toEqual(labels(nav.main).sort());
      }
    }
  });
});

describe("besideOnPhones", () => {
  it("puts Forms beside Events for owners, and nobody else", () => {
    const owner = navFor(["owner"]);
    expect(besideOnPhones(owner, EVENTS)).toBe(FORMS);
    expect(besideOnPhones(owner, FORMS)).toBe(EVENTS);
    expect(besideOnPhones(owner, PEOPLE)).toBeNull();
    expect(besideOnPhones(navFor(["site_editor"]), EVENTS)).toBeNull();
  });
});

describe("isActiveOnPhones", () => {
  it("lights a tab for the section beside it", () => {
    const owner = navFor(["owner"]);
    expect(isActiveOnPhones("/forms/123", owner, EVENTS)).toBe(true);
    expect(isActiveOnPhones("/calendar", owner, EVENTS)).toBe(true);
    expect(isActiveOnPhones("/attendance", owner, HOME)).toBe(false);
  });
});

describe("findPlaces", () => {
  const owner = navFor(["owner"], sectionsWith(false));

  it("lists every place before anything is typed", () => {
    expect(findPlaces(owner, " ")).toEqual([...sectionsWith(false), ACCOUNT, SETTINGS]);
  });

  it("finds a place by its name or by what's in it", () => {
    expect(findPlaces(owner, "Form")).toEqual([FORMS]);
    expect(findPlaces(owner, "back")).toEqual([SYSTEM]);
    expect(findPlaces(owner, "sign-up")).toEqual([FORMS]);
    expect(findPlaces(owner, "cal")).toEqual([EVENTS]);
    expect(findPlaces(owner, "zzz")).toEqual([]);
  });

  it("never offers a place the person can't open", () => {
    expect(findPlaces(navFor(["site_editor"]), "storage")).toEqual([]);
  });
});

describe("MAIN_ITEMS", () => {
  it("is the sections, in the sidebar's order", () => {
    expect(MAIN_ITEMS[0]).toBe(HOME);
    expect(MAIN_ITEMS.at(-1)).toBe(SYSTEM);
  });
});
