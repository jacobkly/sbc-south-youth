import type { Enums, Tables } from "@/lib/database.types";
import { formatMonthDay, todayInLA } from "@/lib/dates";
import { isFree, type SignUpSettings } from "./settings";

/**
 * How an event's Sign-ups screen reads them and sorts its people,
 * kept apart from the database so each case can be tested.
 */

export type RegistrationStatus = Enums<{ schema: "site" }, "registration_status">;

export type Registration = Pick<
  Tables<{ schema: "site" }, "registrations">,
  | "id"
  | "event_id"
  | "first_name"
  | "last_name"
  | "phone"
  | "email"
  | "is_minor"
  | "guardian_name"
  | "guardian_phone"
  | "guardian_agreed"
  | "emergency_name"
  | "emergency_phone"
  | "food_note"
  | "other_note"
  | "status"
  | "pay_method"
  | "payer_name"
  | "said_paid_at"
  | "paid_at"
  | "cancelled_at"
  | "created_at"
>;

/**
 * Where someone is, as an owner sorts them. The database keeps a status and
 * two dates, and this reads them together:
 *
 * - check: says they paid, and nobody has seen the money yet
 * - owes: has a spot and hasn't paid, like someone bringing cash
 * - paid: has a spot, and an owner saw the money
 * - going: has a spot at a free event
 * - unpaid: signed up, but never said how they're paying, so has no spot
 */
export const GROUPS = ["check", "owes", "paid", "going", "unpaid", "waitlisted", "cancelled"] as const;
export type Group = (typeof GROUPS)[number];

export type Counts = {
  /** People with a spot. */
  taken: number;
  /** People on the waitlist, whether or not they say they paid. */
  waiting: number;
  groups: Record<Group, number>;
};

export type SignUpEvent = {
  id: string;
  title: string;
  slug: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  status: Tables<{ schema: "site" }, "events">["status"];
  settings: SignUpSettings;
  counts: Counts;
};

export const STATUSES: readonly RegistrationStatus[] = ["unpaid", "waitlisted", "registered", "cancelled"];

/** What the database's own statuses are called, for Activity. */
export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  unpaid: "Not paid",
  waitlisted: "Waitlist",
  registered: "Has a spot",
  cancelled: "Cancelled",
};

export const GROUP_LABELS: Record<Group, string> = {
  check: "To check",
  owes: "Owes",
  paid: "Paid",
  going: "Going",
  unpaid: "Not paid",
  waitlisted: "Waitlist",
  cancelled: "Cancelled",
};

export function groupOf(person: Pick<Registration, "status" | "said_paid_at" | "paid_at">, free: boolean): Group {
  const unchecked = person.said_paid_at !== null && person.paid_at === null;
  if (person.status === "cancelled" || person.status === "unpaid") return person.status;
  if (person.status === "waitlisted") return unchecked ? "check" : "waitlisted";
  if (person.paid_at) return "paid";
  if (free) return "going";
  return unchecked ? "check" : "owes";
}

export function parseGroup(value: string | string[] | undefined): Group | null {
  return GROUPS.find((group) => group === value) ?? null;
}

/** The groups to list for an event: the ones it always has, and any other with people in it. */
export function groupsShown(counts: Counts, free: boolean, current: Group | null = null): Group[] {
  const always: Group[] = free ? ["going", "waitlisted"] : ["check", "owes", "paid", "unpaid", "waitlisted"];
  return GROUPS.filter((group) => always.includes(group) || counts.groups[group] > 0 || group === current);
}

/** Where the list opens: the first group with anyone in it, so payments to check come up first. */
export function firstGroup(counts: Counts, free: boolean): Group {
  const shown = groupsShown(counts, free);
  return shown.find((group) => counts.groups[group] > 0) ?? shown[0];
}

export function signUpsHref(eventId: string, group?: Group): string {
  return `/events/${eventId}/sign-ups${group ? `?group=${group}` : ""}`;
}

export const personHref = (id: string) => `/events/sign-up/${id}`;

/** Whether the site is taking sign-ups, and why not. site.signup_state() is what decides. */
export function stateOf(
  event: Pick<SignUpEvent, "status" | "starts_at" | "settings" | "counts">,
  now: Date,
): { open: boolean; text: string } {
  const { settings, counts } = event;
  const no = (text: string) => ({ open: false, text });
  if (event.status === "cancelled") return no("Closed, since the event is cancelled");
  if (Date.parse(event.starts_at) <= now.getTime()) return no("Closed, since the event has started");
  if (!settings.is_open) return no("Closed");
  if (settings.closes_on && settings.closes_on < todayInLA(now)) {
    return no(`Closed after ${formatMonthDay(settings.closes_on)}`);
  }
  if (event.status === "draft") return no("Opens when the event is published");
  if (settings.spots !== null && counts.taken >= settings.spots) return no("Full, so new people join the waitlist");
  // A spot that opens goes to someone waiting, so the form stays a waitlist until they're gone.
  if (settings.spots !== null && counts.waiting > 0) {
    const left = settings.spots - counts.taken;
    return no(left === 1 ? "A spot is open for the waitlist" : `${left} spots are open for the waitlist`);
  }
  return { open: true, text: settings.closes_on ? `Open through ${formatMonthDay(settings.closes_on)}` : "Open" };
}

/** "3 of 40 spots taken", or "3 going" without a limit, and how many are on the waitlist. */
export function spotsText({ settings, counts }: Pick<SignUpEvent, "settings" | "counts">): string {
  const { spots } = settings;
  const taken =
    spots === null ? `${counts.taken} going` : `${counts.taken} of ${spots} ${spots === 1 ? "spot" : "spots"} taken`;
  return counts.waiting === 0 ? taken : `${taken}, ${counts.waiting} on the waitlist`;
}

/** "2 payments to check", or null when there aren't any. */
export function toCheckText({ groups }: Counts): string | null {
  if (groups.check === 0) return null;
  return `${groups.check} ${groups.check === 1 ? "payment" : "payments"} to check`;
}

/** Whether someone can be given a spot right now. */
export function hasRoom(settings: Pick<SignUpSettings, "spots">, counts: Pick<Counts, "taken">): boolean {
  return settings.spots === null || counts.taken < settings.spots;
}

export function countPeople(
  people: readonly Pick<Registration, "status" | "said_paid_at" | "paid_at">[],
  settings: Pick<SignUpSettings, "price_cents" | "how_to_pay">,
): Counts {
  const free = isFree(settings);
  const groups = { check: 0, owes: 0, paid: 0, going: 0, unpaid: 0, waitlisted: 0, cancelled: 0 };
  for (const person of people) groups[groupOf(person, free)] += 1;
  const having = (status: RegistrationStatus) => people.filter((person) => person.status === status).length;
  return { taken: having("registered"), waiting: having("waitlisted"), groups };
}

export const fullName = (person: Pick<Registration, "first_name" | "last_name">) =>
  `${person.first_name} ${person.last_name}`;

const time = (instant: string | null) => (instant ? Date.parse(instant) : 0);

type Listed = Pick<
  Registration,
  "id" | "status" | "created_at" | "said_paid_at" | "paid_at" | "cancelled_at"
>;

/**
 * One group's people. Payments to check go in the order people said they
 * paid, paid people by when the money was seen, cancelled ones newest first,
 * and everyone else in the order they signed up.
 */
export function peopleIn<P extends Listed>(people: readonly P[], group: Group, free: boolean): P[] {
  const key = (person: P) => {
    if (group === "check") return time(person.said_paid_at);
    if (group === "paid") return time(person.paid_at);
    if (group === "cancelled") return -time(person.cancelled_at);
    return time(person.created_at);
  };
  return people
    .filter((person) => groupOf(person, free) === group)
    .sort((a, b) => key(a) - key(b) || a.id.localeCompare(b.id));
}

/** Everyone with a spot by last name, for the printed list. */
export function peopleGoing<P extends Pick<Registration, "id" | "status" | "first_name" | "last_name">>(
  people: readonly P[],
): P[] {
  return people
    .filter((person) => person.status === "registered")
    .sort(
      (a, b) =>
        a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name) || a.id.localeCompare(b.id),
    );
}

export const PAY_METHODS: Record<NonNullable<Registration["pay_method"]>, string> = {
  cash_app: "Cash App",
  zelle: "Zelle",
  cash: "cash",
};

/** What someone said about paying, in a sentence, or null when they haven't said anything. */
export function payText(person: Pick<Registration, "pay_method" | "payer_name" | "said_paid_at">): string | null {
  if (person.pay_method === "cash") return "Paying cash";
  if (!person.pay_method || !person.said_paid_at) return null;
  const from = person.payer_name ? ` from ${person.payer_name}` : "";
  return `Says they paid with ${PAY_METHODS[person.pay_method]}${from}`;
}

/** Whether a search finds someone, by their name, their parent's, whoever paid, or part of a phone number. */
export function matches(
  person: Pick<
    Registration,
    "first_name" | "last_name" | "guardian_name" | "payer_name" | "phone" | "guardian_phone"
  >,
  query: string,
): boolean {
  const words = query.trim().toLowerCase();
  if (!words) return true;
  const names = [fullName(person), person.guardian_name ?? "", person.payer_name ?? ""];
  if (names.some((name) => name.toLowerCase().includes(words))) return true;
  const digits = words.replace(/\D/g, "");
  if (digits.length < 3 || /[a-z]/.test(words)) return false;
  return [person.phone, person.guardian_phone ?? ""].some((phone) => phone.replace(/\D/g, "").includes(digits));
}

/** What saving a status did, in a sentence. */
export function statusMessage(firstName: string, status: RegistrationStatus): string {
  if (status === "registered") return `${firstName} has a spot.`;
  if (status === "waitlisted") return `${firstName} is on the waitlist.`;
  if (status === "unpaid") return `${firstName} is back in Not paid, without a spot.`;
  return `${firstName}'s sign-up is cancelled.`;
}

/** Events with sign-ups, coming ones first by date, then past ones, latest first. */
export function sortEvents<E extends Pick<SignUpEvent, "id" | "starts_at" | "ends_at">>(
  events: readonly E[],
  now: Date,
): { coming: E[]; past: E[] } {
  const over = (event: E) => Date.parse(event.ends_at) <= now.getTime();
  const byStart = (a: E, b: E) => time(a.starts_at) - time(b.starts_at) || a.id.localeCompare(b.id);
  return {
    coming: events.filter((event) => !over(event)).sort(byStart),
    past: events.filter(over).sort((a, b) => byStart(b, a)),
  };
}
