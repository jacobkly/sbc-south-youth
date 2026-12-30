"use server";

import { refresh, updateTag } from "next/cache";
import { requireRole } from "@/lib/portal/auth/require-role";
import { actionError } from "@/lib/portal/errors";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, statusMessage, type RegistrationStatus } from "./list";
import { countRegistered, loadEventSettings, loadPerson } from "./queries";
import { checkSettings, type SettingsErrors, type SettingsValues } from "./settings";

/**
 * Sign-up changes run as the signed-in owner, so RLS, the triggers, and
 * site.set_registration_status() check each one again. That function also
 * makes sure the last spot goes to one person. Each change refreshes the
 * site's cached sign-ups, since a spot taken or freed can fill or reopen them.
 */

export type SettingsResult =
  | { status: "invalid"; errors: SettingsErrors }
  | { status: "failed"; message: string }
  | { status: "done"; message: string };

export type SignUpResult = { status: "failed"; message: string } | { status: "done"; message: string };

const REFUSAL = "Only owners can change sign-ups.";
const GONE = "That sign-up isn't here anymore. Go back to Sign-ups and try again.";

function failed(message: string): { status: "failed"; message: string } {
  return { status: "failed", message };
}

/** Saves an event's sign-up settings, and gives it sign-ups if it had none. */
export async function saveSettings(eventId: string, values: SettingsValues): Promise<SettingsResult> {
  const owner = await requireRole("owner", REFUSAL);
  if ("refused" in owner) return failed(owner.refused);

  const found = await loadEventSettings(eventId);
  if (!found) return failed("That event isn't here anymore. Go back to Sign-ups and try again.");
  const { event, settings } = found;

  const check = checkSettings(values, event.starts_at, settings ? await countRegistered(event.id) : 0);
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

/** Marks someone paid, which gives them a spot, puts them back on the waitlist, or cancels their sign-up. */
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
