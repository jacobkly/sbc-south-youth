"use server";

import { refresh, updateTag } from "next/cache";
import { requireRole } from "@/lib/portal/auth/require-role";
import { actionError } from "@/lib/portal/errors";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, statusMessage, type RegistrationStatus } from "./list";
import { checkPerson, type PersonErrors, type PersonValues } from "./person";
import { countTaken, loadEventSettings, loadPerson } from "./queries";
import { checkSettings, type SettingsErrors, type SettingsValues } from "./settings";

/**
 * Sign-up changes run as the signed-in owner, so RLS, the triggers, and the
 * owner-only functions in the site schema check each one again. Those also
 * make sure the last spot goes to one person. Each change refreshes the
 * site's cached sign-ups, since a spot taken or freed can fill or reopen them.
 */

export type SettingsResult =
  | { status: "invalid"; errors: SettingsErrors }
  | { status: "failed"; message: string }
  | { status: "done"; message: string };

export type SignUpResult = { status: "failed"; message: string } | { status: "done"; message: string };

export type PersonResult =
  | { status: "invalid"; errors: PersonErrors }
  | { status: "failed"; message: string }
  | { status: "done"; id: string };

const REFUSAL = "Only owners can change sign-ups.";
const GONE = "That sign-up isn't here anymore. Go back to Forms and try again.";

function failed(message: string): { status: "failed"; message: string } {
  return { status: "failed", message };
}

/** Saves an event's sign-up settings, and gives it sign-ups if it had none. */
export async function saveSettings(eventId: string, values: SettingsValues): Promise<SettingsResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);

  const found = await loadEventSettings(eventId);
  if (!found) return failed("That event isn't here anymore. Go back to Forms and try again.");
  const { event, settings } = found;

  const check = checkSettings(values, event.starts_at, settings ? await countTaken(event.id) : 0);
  if (!check.ok) return { status: "invalid", errors: check.errors };

  const table = (await createClient()).schema("site").from("event_signups");
  const { error } = settings
    ? await table.update(check.row).eq("event_id", event.id)
    : await table.insert({ event_id: event.id, ...check.row });
  if (error) {
    const fallback = "Couldn't save the settings. Check your connection and try again.";
    return failed(await actionError("Save sign-up settings", error, fallback));
  }

  updateTag("events");
  refresh();
  return { status: "done", message: check.row.is_open ? "Saved. Sign-ups are on." : "Saved. Sign-ups are off." };
}

/** Gives someone a spot, takes it back, puts them on the waitlist, or cancels their sign-up. */
export async function setStatus(id: string, status: RegistrationStatus): Promise<SignUpResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);
  if (!STATUSES.includes(status)) return failed("Pick what to change, and try again.");

  const person = await loadPerson(id);
  if (!person) return failed(GONE);

  const supabase = await createClient();
  const { error } = await supabase
    .schema("site")
    .rpc("set_registration_status", { p_id: person.id, p_status: status });
  if (error) {
    const fallback = "Couldn't save that. Check your connection and try again.";
    const message = await actionError("Change a sign-up", error, fallback);
    refresh();
    return failed(message);
  }

  updateTag("events");
  refresh();
  return { status: "done", message: statusMessage(person.first_name, status) };
}

/** Marks that the money came, which gives them a spot if they had none, or takes that back. */
export async function setPaid(id: string, paid: boolean): Promise<SignUpResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);

  const person = await loadPerson(id);
  if (!person) return failed(GONE);

  const supabase = await createClient();
  const { error } = await supabase
    .schema("site")
    .rpc("set_registration_paid", { p_id: person.id, p_paid: paid === true });
  if (error) {
    const fallback = "Couldn't save that. Check your connection and try again.";
    const message = await actionError("Mark a sign-up paid", error, fallback);
    refresh();
    return failed(message);
  }

  updateTag("events");
  refresh();
  const { first_name: name } = person;
  return { status: "done", message: paid ? `${name} is paid up.` : `${name} isn't marked paid anymore.` };
}

/** Adds someone by hand. They get a spot if one is left, or else a place on the waitlist. */
export async function addPerson(eventId: string, values: PersonValues): Promise<PersonResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);
  const found = await loadEventSettings(eventId);
  if (!found?.settings) return failed("That event isn't here anymore. Go back to Forms and try again.");
  const check = checkPerson(values);
  if (!check.ok) return { status: "invalid", errors: check.errors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .rpc("add_registration", { p_event_id: found.event.id, p_answers: check.answers });
  if (error) {
    const fallback = "Couldn't add them. Check your connection and try again.";
    return failed(await actionError("Add a sign-up", error, fallback));
  }

  updateTag("events");
  refresh();
  return { status: "done", id: data };
}

/** Fixes someone's answers. Their spot and payment stay as they are. */
export async function updatePerson(id: string, values: PersonValues): Promise<PersonResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);
  const person = await loadPerson(id);
  if (!person) return failed(GONE);
  const check = checkPerson(values);
  if (!check.ok) return { status: "invalid", errors: check.errors };

  const supabase = await createClient();
  const { error } = await supabase
    .schema("site")
    .rpc("update_registration", { p_id: person.id, p_answers: check.answers });
  if (error) {
    const fallback = "Couldn't save that. Check your connection and try again.";
    return failed(await actionError("Change a sign-up's answers", error, fallback));
  }

  refresh();
  return { status: "done", id: person.id };
}

/** Deletes a cancelled sign-up's answers for good. The screen leaves the page itself. */
export async function deleteSignUp(id: string): Promise<SignUpResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);

  const person = await loadPerson(id);
  if (!person) return { status: "done", message: "That sign-up was already deleted." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("registrations")
    .delete()
    .eq("id", person.id)
    .select("id");
  if (error) {
    const fallback = "Couldn't delete the sign-up. Check your connection and try again.";
    return failed(await actionError("Delete a sign-up", error, fallback));
  }
  // RLS leaves out anyone who isn't cancelled.
  if (data.length === 0) return failed("Cancel the sign-up first, then delete it.");
  return { status: "done", message: `${person.first_name}'s sign-up is deleted.` };
}
