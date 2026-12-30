import "server-only";
import { actionError } from "@/lib/portal/errors";
import { createClient } from "@/lib/supabase/server";
import { countTaken, loadEventSettings } from "./queries";
import { checkSettings, type SettingsErrors, type SettingsValues, type SignUpSettings } from "./settings";

/**
 * An event's sign-ups save with the event, in two steps: the plan is
 * checked before the event saves, and written after, once a new event has
 * an id. Both run as the signed-in owner, so RLS checks them again.
 */

export type SignUpPlan =
  | { kind: "invalid"; errors: SettingsErrors }
  /** It never had sign-ups and still doesn't. */
  | { kind: "nothing" }
  | { kind: "close" }
  | { kind: "save"; row: SignUpSettings; exists: boolean };

/** What to save for an event that starts then. `eventId` is null for a new one. */
export async function planSignUps(
  eventId: string | null,
  values: SettingsValues,
  startsAt: string,
): Promise<SignUpPlan> {
  const settings = eventId ? ((await loadEventSettings(eventId))?.settings ?? null) : null;
  // The rest stays as it was, so turning sign-ups back on brings it back.
  if (values.isOpen !== true) return { kind: settings?.is_open ? "close" : "nothing" };

  const check = checkSettings(values, startsAt, eventId && settings ? await countTaken(eventId) : 0);
  if (!check.ok) return { kind: "invalid", errors: check.errors };
  return { kind: "save", row: check.row, exists: settings !== null };
}

/** Writes the plan. Says why when it couldn't, since the event itself has already saved. */
export async function saveSignUps(
  eventId: string,
  plan: Exclude<SignUpPlan, { kind: "invalid" }>,
): Promise<string | null> {
  if (plan.kind === "nothing") return null;
  const table = (await createClient()).schema("site").from("event_signups");
  const { error } =
    plan.kind === "close"
      ? await table.update({ is_open: false }).eq("event_id", eventId)
      : plan.exists
        ? await table.update(plan.row).eq("event_id", eventId)
        : await table.insert({ event_id: eventId, ...plan.row });
  if (!error) return null;
  return actionError("Save an event's sign-ups", error, "The event saved, but its sign-ups didn't. Try saving again.");
}
