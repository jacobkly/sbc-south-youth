import "server-only";
import { isId } from "@/lib/portal/photos/schema";
import { createClient } from "@/lib/supabase/server";
import { countPeople, type Registration, type SignUpEvent } from "./list";
import { settingsValues, type SettingsValues, type SignUpSettings } from "./settings";

/**
 * What the sign-up screens read, as the signed-in owner. RLS decides what
 * comes back, so anyone else gets nothing.
 */

const EVENT = "id, title, slug, starts_at, ends_at, all_day, status";
const SETTINGS = `is_open, min_age, spots, closes_on, price_cents, how_to_pay,
  ask_emergency, ask_food, ask_other` as const;
const PERSON = `id, event_id, first_name, last_name, phone, email, is_minor, guardian_name, guardian_phone,
  guardian_agreed, emergency_name, emergency_phone, food_note, other_note, status,
  pay_method, payer_name, said_paid_at, paid_at, cancelled_at, created_at` as const;

/** An event's people come in one read. The API stops at 1,000 rows, far past any camp's list. */
const MAX_PEOPLE = 1000;

export type EventBasics = Omit<SignUpEvent, "settings" | "counts">;

const toId = (id: unknown) => {
  const lower = typeof id === "string" ? id.toLowerCase() : null;
  return isId(lower) ? lower : null;
};

/** Just enough of each person to count them. */
async function loadStates(eventId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("registrations")
    .select("status, said_paid_at, paid_at")
    .eq("event_id", eventId)
    .limit(MAX_PEOPLE);
  if (error) throw error;
  return data;
}

/** Every event that takes sign-ups or has any, with how many people are where. */
export async function loadSignUpEvents(): Promise<SignUpEvent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("event_signups")
    .select(`${SETTINGS}, events!inner(${EVENT})`);
  if (error) throw error;
  const events = await Promise.all(
    data.map(async ({ events, ...settings }) => {
      const people = await loadStates(events.id);
      return { ...events, settings, counts: countPeople(people, settings), anyone: people.length > 0 };
    }),
  );
  // Nobody can sign up for a draft yet, or once sign-ups are off, so those only count with people in them.
  return events.filter(({ settings, status, anyone }) => anyone || (settings.is_open && status !== "draft"));
}

/** One event with its settings, which are null until it takes sign-ups. Null when there's no such event. */
export async function loadEventSettings(
  id: unknown,
): Promise<{ event: EventBasics; settings: SignUpSettings | null } | null> {
  const eventId = toId(id);
  if (!eventId) return null;
  const site = (await createClient()).schema("site");
  const [event, settings] = await Promise.all([
    site.from("events").select(EVENT).eq("id", eventId).maybeSingle(),
    site.from("event_signups").select(SETTINGS).eq("event_id", eventId).maybeSingle(),
  ]);
  if (event.error) throw event.error;
  if (settings.error) throw settings.error;
  return event.data && { event: event.data, settings: settings.data };
}

/**
 * What the event editor starts with: its sign-ups, how many people have a
 * spot, and whether it has ever taken any. Null id for a new event.
 */
export async function loadEventSignUps(
  id: string | null,
): Promise<{ values: SettingsValues; taken: number; set: boolean }> {
  const settings = id ? ((await loadEventSettings(id))?.settings ?? null) : null;
  return { values: settingsValues(settings), taken: id && settings ? await countTaken(id) : 0, set: settings !== null };
}

/** How many people have a spot. */
export async function countTaken(eventId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .schema("site")
    .from("registrations")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .eq("status", "registered");
  if (error) throw error;
  return count ?? 0;
}

/** Everyone who signed up for an event, whatever their status. */
export async function loadPeople(eventId: string): Promise<Registration[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("registrations")
    .select(PERSON)
    .eq("event_id", eventId)
    .order("created_at")
    .order("id")
    .limit(MAX_PEOPLE);
  if (error) throw error;
  return data;
}

/** One sign-up, or null when it isn't there or isn't theirs to see. */
export async function loadPerson(id: unknown): Promise<Registration | null> {
  const personId = toId(id);
  if (!personId) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("registrations")
    .select(PERSON)
    .eq("id", personId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
