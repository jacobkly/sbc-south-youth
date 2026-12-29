import { describe, expect, it } from "vitest";
import {
  ACCOUNT,
  ACTIVITY,
  DASHBOARD,
  INCOME,
  isActive,
  isTabActive,
  MY_NEW_REQUEST,
  MY_REQUESTS,
  navFor,
  NEW_REQUEST,
  PAYEES,
  placesFor,
  REPORTS,
  REQUESTS,
  SETTINGS,
} from "./nav-items";

describe("navFor", () => {
  it("gives admins every team page, with the add menu between the phone's tabs", () => {
    const nav = navFor({ role: "admin", requester: false });
    expect(nav.home).toBe(DASHBOARD);
    expect(nav.create).toBe(NEW_REQUEST);
    expect(nav.addMenu).toBe(true);
    expect(nav.tabs).toEqual({ left: [DASHBOARD, REQUESTS], right: [INCOME, REPORTS] });
    expect(nav.shortcuts).toEqual([ACTIVITY]);
    expect(nav.main).toEqual([DASHBOARD, REQUESTS, INCOME, REPORTS, PAYEES, ACTIVITY]);
    expect(nav.own).toEqual([]);
    expect(nav.menu).toEqual([ACCOUNT, SETTINGS]);
    expect(nav.search).toBe(true);
  });

  it("gives viewers the same tabs, without adding or Activity", () => {
    const nav = navFor({ role: "viewer", requester: false });
    expect(nav.create).toBeNull();
    expect(nav.addMenu).toBe(false);
    expect(nav.tabs).toEqual({ left: [DASHBOARD, REQUESTS], right: [INCOME, REPORTS] });
    expect(nav.shortcuts).toEqual([]);
    expect(nav.main).toEqual([DASHBOARD, REQUESTS, INCOME, REPORTS, PAYEES]);
    expect(nav.menu).toEqual([ACCOUNT, SETTINGS]);
  });

  it("gives a viewer who also requests their own requests, and a new one of their own", () => {
    const nav = navFor({ role: "viewer", requester: true });
    expect(nav.create).toBe(MY_NEW_REQUEST);
    expect(nav.addMenu).toBe(false);
    expect(nav.main).toEqual([DASHBOARD, REQUESTS, INCOME, REPORTS, PAYEES, MY_REQUESTS]);
    expect(nav.own).toEqual([MY_REQUESTS]);
  });

  it("adds My requests for an admin who's also a requester, keeping the team's add menu", () => {
    const nav = navFor({ role: "admin", requester: true });
    expect(nav.create).toBe(NEW_REQUEST);
    expect(nav.addMenu).toBe(true);
    expect(nav.own).toEqual([MY_REQUESTS]);
    expect(nav.main.at(-1)).toBe(MY_REQUESTS);
  });

  it("gives someone who only requests just their requests and account", () => {
    const nav = navFor({ role: "member", requester: true });
    expect(nav.home).toBe(MY_REQUESTS);
    expect(nav.create).toBe(MY_NEW_REQUEST);
    expect(nav.addMenu).toBe(false);
    expect(nav.tabs).toEqual({ left: [MY_REQUESTS], right: [ACCOUNT] });
    expect(nav.shortcuts).toEqual([]);
    expect(nav.main).toEqual([MY_REQUESTS]);
    expect(nav.own).toEqual([]);
    expect(nav.menu).toEqual([ACCOUNT]);
    expect(nav.search).toBe(false);
  });

  it("puts every page within reach on a phone: a tab, a shortcut, the account menu, or beside Requests", () => {
    for (const role of ["admin", "viewer", "member"] as const) {
      for (const requester of [true, false]) {
        const nav = navFor({ role, requester });
        const reachable = [...nav.tabs.left, ...nav.tabs.right, ...nav.shortcuts, ...nav.own, ...nav.menu, PAYEES];
        for (const item of nav.main) expect(reachable).toContain(item);
      }
    }
  });
});

describe("placesFor", () => {
  it("lists every page someone can open, once each", () => {
    const hrefs = placesFor({ role: "admin", requester: true }).map((place) => place.href);
    expect(hrefs).toEqual(expect.arrayContaining(["/admin", "/admin/requests/new", "/admin/settings/import", "/my", "/account"]));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("leaves out what only admins can open", () => {
    const hrefs = placesFor({ role: "viewer", requester: false }).map((place) => place.href);
    expect(hrefs).not.toContain("/admin/activity");
    expect(hrefs).not.toContain("/admin/requests/new");
    expect(hrefs).not.toContain("/admin/settings/import");
  });
});

describe("isTabActive", () => {
  it("lights Requests on the payee pages, which sit beside it on a phone", () => {
    expect(isTabActive("/admin/payees/p1", REQUESTS)).toBe(true);
    expect(isTabActive("/admin/payees", INCOME)).toBe(false);
    expect(isTabActive("/admin/requests/r1", REQUESTS)).toBe(true);
    expect(isTabActive("/admin", DASHBOARD)).toBe(true);
  });
});

describe("isActive", () => {
  it("marks home only on itself", () => {
    expect(isActive("/admin", DASHBOARD.href)).toBe(true);
    expect(isActive("/admin/requests", DASHBOARD.href)).toBe(false);
  });

  it("marks a list on its pages, but not on New", () => {
    expect(isActive("/admin/requests/r1", REQUESTS.href)).toBe(true);
    expect(isActive("/admin/requests/new", REQUESTS.href)).toBe(false);
    expect(isActive("/my/r1", MY_REQUESTS.href)).toBe(true);
    expect(isActive("/my/r1/edit", MY_REQUESTS.href)).toBe(true);
    expect(isActive("/my/new", MY_REQUESTS.href)).toBe(false);
    expect(isActive("/my/new", MY_NEW_REQUEST.href)).toBe(true);
  });

  it("doesn't mix up paths that only start the same", () => {
    expect(isActive("/myself", MY_REQUESTS.href)).toBe(false);
  });
});
