import type { Enums, Tables } from "@/lib/database.types";
import { formatMonthDay, todayInLA } from "@/lib/dates";
import type { SignUpSettings } from "./settings";

/**
 * How the Sign-ups screen reads an event's sign-ups and sorts its people,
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
  | "paid_at"
  | "cancelled_at"
  | "created_at"
>;

export type StatusCounts = Record<RegistrationStatus, number>;

export type SignUpEvent = {
  id: string;
  title: string;
  slug: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  status: Tables<{ schema: "site" }, "events">["status"];
  settings: SignUpSettings;
  counts: StatusCounts;
};

export const STATUSES: readonly RegistrationStatus[] = ["waitlisted", "registered", "cancelled"];

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  waitlisted: "Waitlist",
  registered: "Registered",
  cancelled: "Cancelled",
};

export function parseStatus(value: string | string[] | undefined): RegistrationStatus {
  return STATUSES.find((status) => status === value) ?? "waitlisted";
}

export function signUpsHref(eventId: string, status: RegistrationStatus = "waitlisted"): string {
  return `/sign-ups/${eventId}${status === "waitlisted" ? "" : `?status=${status}`}`;
}

export const personHref = (id: string) => `/sign-ups/person/${id}`;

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
  if (counts.registered >= settings.spots) return no("Full");
  return { open: true, text: settings.closes_on ? `Open through ${formatMonthDay(settings.closes_on)}` : "Open" };
}

/** "3 of 40 spots taken", with how many are waiting to pay. */
export function spotsText({ settings, counts }: Pick<SignUpEvent, "settings" | "counts">): string {
  const taken = `${counts.registered} of ${settings.spots} ${settings.spots === 1 ? "spot" : "spots"} taken`;
  return counts.waitlisted === 0 ? taken : `${taken}, ${counts.waitlisted} on the waitlist`;
}

export function countStatuses(people: readonly Pick<Registration, "status">[]): StatusCounts {
  const counts: StatusCounts = { waitlisted: 0, registered: 0, cancelled: 0 };
  for (const { status } of people) counts[status] += 1;
  return counts;
}

export const fullName = (person: Pick<Registration, "first_name" | "last_name">) =>
  `${person.first_name} ${person.last_name}`;

const time = (instant: string | null) => (instant ? Date.parse(instant) : 0);

/**
 * One status's people. The waitlist goes in the order they signed up,
 * registered people by when they paid, and cancelled ones newest first.
 */
export function peopleIn<P extends Pick<Registration, "id" | "status" | "created_at" | "paid_at" | "cancelled_at">>(
  people: readonly P[],
  status: RegistrationStatus,
): P[] {
  const key = {
    waitlisted: (person: P) => time(person.created_at),
    registered: (person: P) => time(person.paid_at),
    cancelled: (person: P) => -time(person.cancelled_at),
  }[status];
  return people
    .filter((person) => person.status === status)
    .sort((a, b) => key(a) - key(b) || a.id.localeCompare(b.id));
}

/** Whether a search finds someone, by their name, their parent's, or part of a phone number. */
export function matches(
  person: Pick<Registration, "first_name" | "last_name" | "guardian_name" | "phone" | "guardian_phone">,
  query: string,
): boolean {
  const words = query.trim().toLowerCase();
  if (!words) return true;
  if ([fullName(person), person.guardian_name ?? ""].some((name) => name.toLowerCase().includes(words))) return true;
  const digits = words.replace(/\D/g, "");
  if (digits.length < 3 || /[a-z]/.test(words)) return false;
  return [person.phone, person.guardian_phone ?? ""].some((phone) => phone.replace(/\D/g, "").includes(digits));
}

/** What saving a status did, in a sentence. */
export function statusMessage(firstName: string, status: RegistrationStatus): string {
  if (status === "registered") return `${firstName} is registered.`;
  if (status === "waitlisted") return `${firstName} is back on the waitlist.`;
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
