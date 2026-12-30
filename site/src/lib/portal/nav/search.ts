import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { hasRole, type AppRole } from "@/lib/portal/roles";

const MAX_EACH = 5;

export type SearchMatches = {
  /** Leaders with an account. */
  people: { id: string; name: string }[];
  events: { id: string; title: string; starts_at: string; all_day: boolean }[];
  /** People who filled out a form for an event. */
  signUps: { id: string; name: string; event: string }[];
};

/**
 * What's typed, as words to look for. Characters that mean something in a
 * pattern or a filter are dropped, so a word only ever matches itself.
 */
export function searchWords(term: string): string[] {
  return term
    .replace(/[%_*\\"(),.:]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
}

export const countMatches = (found: SearchMatches) => found.people.length + found.events.length + found.signUps.length;

/**
 * The people, events, and sign-ups that match every word, as the signed-in
 * person. RLS decides what comes back, and the roles only save asking for
 * what they can't read. Throws if a query fails.
 */
export async function searchPortal(
  supabase: SupabaseClient<Database>,
  term: string,
  roles: readonly AppRole[],
): Promise<SearchMatches> {
  const words = searchWords(term);
  if (words.length === 0) return { people: [], events: [], signUps: [] };
  const [people, events, signUps] = await Promise.all([
    hasRole(roles, "owner") ? findPeople(supabase, words) : [],
    hasRole(roles, "site_editor") ? findEvents(supabase, words) : [],
    hasRole(roles, "owner") ? findSignUps(supabase, words) : [],
  ]);
  return { people, events, signUps };
}

async function findPeople(supabase: SupabaseClient<Database>, words: string[]): Promise<SearchMatches["people"]> {
  let query = supabase.from("users").select("id, full_name, email");
  for (const word of words) query = query.or(`full_name.ilike."%${word}%",email.ilike."%${word}%"`);
  const { data, error } = await query.order("full_name").limit(MAX_EACH);
  if (error) throw error;
  return data.map((user) => ({ id: user.id, name: user.full_name.trim() || user.email }));
}

async function findEvents(supabase: SupabaseClient<Database>, words: string[]): Promise<SearchMatches["events"]> {
  let query = supabase.schema("site").from("events").select("id, title, starts_at, all_day");
  for (const word of words) query = query.ilike("title", `%${word}%`);
  const { data, error } = await query.order("starts_at", { ascending: false }).limit(MAX_EACH);
  if (error) throw error;
  return data;
}

async function findSignUps(supabase: SupabaseClient<Database>, words: string[]): Promise<SearchMatches["signUps"]> {
  let query = supabase
    .schema("site")
    .from("registrations")
    .select("id, first_name, last_name, events!inner(title)");
  for (const word of words) query = query.or(`first_name.ilike."%${word}%",last_name.ilike."%${word}%"`);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(MAX_EACH);
  if (error) throw error;
  return data.map((person) => ({
    id: person.id,
    name: `${person.first_name} ${person.last_name}`,
    event: person.events.title,
  }));
}
