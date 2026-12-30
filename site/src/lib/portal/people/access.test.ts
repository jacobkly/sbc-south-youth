import { describe, expect, it } from "vitest";
import { APP_ROLES, type AppRole } from "@/lib/portal/roles";
import {
  ACCESS_GROUPS,
  accessSummary,
  offeredRoles,
  parseAccessApp,
  peopleWithAccess,
  toggleRole,
  type AppAccessRole,
} from "./access";
import type { Person } from "./list";

function person(id: string, roles: AppRole[], status: Person["status"] = "active"): Person {
  return { id, name: id, email: `${id}@example.test`, avatarPath: null, roles, status, seen: "", you: false };
}

describe("ACCESS_GROUPS", () => {
  it("asks about every role but Owner, once", () => {
    const asked = ACCESS_GROUPS.flatMap((group) => group.roles);
    expect([...asked].sort()).toEqual(APP_ROLES.filter((role) => role !== "owner").sort());
  });
});

describe("offeredRoles", () => {
  const portal: AppAccessRole[] = ["site_editor", "attendance", "site_messages"];

  it("leaves Messages out while the site's form is off", () => {
    expect(offeredRoles(portal, { held: [], messagesOn: false })).toEqual(["site_editor", "attendance"]);
  });

  it("keeps Messages for someone who already holds it", () => {
    expect(offeredRoles(portal, { held: ["site_messages"], messagesOn: false })).toEqual(portal);
  });

  it("offers Messages once the form is on", () => {
    expect(offeredRoles(portal, { held: [], messagesOn: true })).toEqual(portal);
  });
});

describe("accessSummary", () => {
  it("says an owner can do everything in both", () => {
    expect(accessSummary(["owner"])).toEqual({ finances: "Everything", portal: "Everything" });
  });

  it("keeps a requester out of the portal", () => {
    expect(accessSummary(["finance_requester"])).toEqual({ finances: "Own requests", portal: null });
  });

  it("says a finance viewer reads headcounts in the portal too", () => {
    expect(accessSummary(["finance_viewer"])).toEqual({ finances: "Reads everything", portal: "Headcounts" });
  });

  it("doesn't add headcounts for someone who enters them", () => {
    expect(accessSummary(["finance_viewer", "attendance"]).portal).toBe("Attendance");
  });

  it("lists both finance roles when someone holds both", () => {
    expect(accessSummary(["finance_requester", "finance_viewer"]).finances).toBe("Reads everything, Own requests");
  });

  it("lists each portal role", () => {
    expect(accessSummary(["site_messages", "attendance", "site_editor"])).toEqual({
      finances: null,
      portal: "Events, Attendance, Messages",
    });
  });

  it("gives nothing for no roles", () => {
    expect(accessSummary([])).toEqual({ finances: null, portal: null });
  });
});

describe("peopleWithAccess", () => {
  const people = [
    person("owner", ["owner"]),
    person("viewer", ["finance_viewer"]),
    person("requester", ["finance_requester"], "invited"),
    person("editor", ["site_editor"]),
    person("gone", ["finance_viewer"], "removed"),
    person("none", [], "no_access"),
  ];
  const ids = (list: Person[]) => list.map(({ id }) => id);

  it("keeps everyone without a filter", () => {
    expect(ids(peopleWithAccess(people, null))).toEqual(ids(people));
  });

  it("finds who can open finances, leaving out removed people", () => {
    expect(ids(peopleWithAccess(people, "finances"))).toEqual(["owner", "viewer", "requester"]);
  });

  it("finds who can open the portal", () => {
    expect(ids(peopleWithAccess(people, "portal"))).toEqual(["owner", "viewer", "editor"]);
  });
});

describe("parseAccessApp", () => {
  it("reads the two apps and ignores anything else", () => {
    expect(["finances", "portal", "site", undefined, ["portal"]].map(parseAccessApp)).toEqual([
      "finances",
      "portal",
      null,
      null,
      null,
    ]);
  });
});

describe("toggleRole", () => {
  it("adds and takes away a role in the portal's order", () => {
    expect(toggleRole(["attendance"], "finance_viewer", true)).toEqual(["finance_viewer", "attendance"]);
    expect(toggleRole(["finance_viewer", "attendance"], "attendance", false)).toEqual(["finance_viewer"]);
  });
});
