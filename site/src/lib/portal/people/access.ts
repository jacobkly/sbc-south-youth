import { sortRoles, type AppRole } from "@/lib/portal/roles";
import type { Person } from "./list";

/** The two apps someone can have access to. */
export type AccessApp = "finances" | "portal";

/** A role that isn't Owner, which covers both apps on its own. */
export type AppAccessRole = Exclude<AppRole, "owner">;

/** Every role but Owner, under the app it's for. The person page and the invite form both ask it this way. */
export const ACCESS_GROUPS: readonly { app: AccessApp; title: string; roles: readonly AppAccessRole[] }[] = [
  { app: "finances", title: "In finances", roles: ["finance_requester", "finance_viewer"] },
  { app: "portal", title: "In the portal", roles: ["site_editor", "attendance", "site_messages"] },
];

/**
 * The roles to offer in a group. Messages has nothing to open while the
 * site's form is off, so it only shows for someone who already holds it.
 */
export function offeredRoles(
  roles: readonly AppAccessRole[],
  { held, messagesOn }: { held: readonly AppRole[]; messagesOn: boolean },
): AppAccessRole[] {
  return roles.filter((role) => role !== "site_messages" || messagesOn || held.includes(role));
}

const FINANCES_WORDS: [AppRole, string][] = [
  ["finance_viewer", "Reads everything"],
  ["finance_requester", "Own requests"],
];
const PORTAL_WORDS: [AppRole, string][] = [
  ["site_editor", "Events"],
  ["attendance", "Attendance"],
  ["site_messages", "Messages"],
];

/**
 * What someone's roles let them do in each app, in a few words, or null for
 * an app they can't open. A finance viewer also reads headcounts, so the
 * portal opens for them too.
 */
export function accessSummary(roles: readonly AppRole[]): Record<AccessApp, string | null> {
  if (roles.includes("owner")) return { finances: "Everything", portal: "Everything" };
  const words = (list: [AppRole, string][]) => list.filter(([role]) => roles.includes(role)).map(([, word]) => word);
  const portal = words(PORTAL_WORDS);
  if (roles.includes("finance_viewer") && !roles.includes("attendance")) portal.push("Headcounts");
  return { finances: words(FINANCES_WORDS).join(", ") || null, portal: portal.join(", ") || null };
}

/** The `?app=` filter on People, or null for everyone. */
export function parseAccessApp(value: unknown): AccessApp | null {
  return value === "finances" || value === "portal" ? value : null;
}

/** The people who can get into an app now, or will once they accept their invite. Removed people can't. */
export function peopleWithAccess(people: readonly Person[], app: AccessApp | null): Person[] {
  if (!app) return [...people];
  return people.filter((person) => person.status !== "removed" && accessSummary(person.roles)[app] !== null);
}

/** The roles after one is ticked or cleared. */
export function toggleRole(roles: readonly AppRole[], role: AppRole, on: boolean): AppRole[] {
  return sortRoles(on ? [...roles, role] : roles.filter((held) => held !== role));
}
