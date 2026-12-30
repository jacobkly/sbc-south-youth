"use server";

import { refresh, updateTag } from "next/cache";
import { type IsoDate, laDateOf } from "@/lib/dates";
import { requireRole } from "@/lib/portal/auth/require-role";
import { eventNights, nightNames, stillOffNote } from "@/lib/portal/calendar/nights";
import { findNightsOff } from "@/lib/portal/calendar/queries";
import { actionError, reportPortalError } from "@/lib/portal/errors";
import { currentCover, setCover, takeDownCover } from "@/lib/portal/photos/event-cover";
import { isId } from "@/lib/portal/photos/schema";
import { hasRole } from "@/lib/portal/roles";
import { planSignUps, saveSignUps } from "@/lib/portal/sign-ups/save";
import { signUpCost, type SettingsErrors, type SettingsValues } from "@/lib/portal/sign-ups/settings";
import { createClient } from "@/lib/supabase/server";
import type { EventRow, EventState } from "./list";
import { loadEvent, takenSlugs } from "./queries";
import { planCancel, planRemove, planRestore, planSave, savedMessage } from "./save";
import type { EventErrors, EventValues } from "./schema";
import { slugify, uniqueSlug } from "./slug";

/**
 * Every event change runs as the signed-in site editor, so RLS, the column
 * grants, and the triggers check it again. Each one refreshes the public
 * site's cached events, so the site and the calendar feed show the change
 * on their next load.
 */

export type SaveResult =
  | { status: "invalid"; errors: EventErrors; signUpErrors?: SettingsErrors }
  | { status: "failed"; message: string }
  | {
      status: "done";
      id: string;
      slug: string;
      state: EventState;
      message: string;
      /** The event saved, but its photo didn't, and why. */
      photoProblem: string | null;
      /** The event saved, but regular youth that Friday didn't change, and why. */
      youthProblem: string | null;
      /** The event saved, but its sign-ups didn't, and why. */
      signUpProblem: string | null;
    };

export type EventActionResult = { status: "failed"; message: string } | { status: "done"; message: string };

const REFUSAL = "You need the Events role to change events.";
const GONE = "That event isn't here anymore. Go back to Events and try again.";
/** Postgres's code for a unique value that's already taken. */
const TAKEN = "23505";
/** Two editors saving events with the same title at once is the only way a free slug gets taken. */
const SLUG_TRIES = 3;

function failed(message: string): { status: "failed"; message: string } {
  return { status: "failed", message };
}

/**
 * Saves the editor: a new event when `id` is null, or changes to one.
 * Publish puts it on the site and in calendars; draft keeps it in the portal.
 * `photoId` is the photo it should have, or null for none. `youthOn` is
 * whether regular youth still meets on the Friday it lands on, or null to
 * leave that as it is. It only changes once the event is out, so a draft
 * never takes youth off the calendar without saying why. `signUps` is
 * whether people need to sign up and how, for owners, or null to leave
 * that as it is.
 */
export async function saveEvent(
  id: string | null,
  values: EventValues,
  intent: "publish" | "draft",
  photoId: string | null,
  youthOn: boolean | null,
  signUps: SettingsValues | null,
): Promise<SaveResult> {
  const editor = await requireRole("site_editor", REFUSAL);
  if ("refused" in editor) return failed(editor.refused);
  if (intent !== "publish" && intent !== "draft") return failed("Pick Publish or Save draft.");
  if (photoId !== null && !isId(photoId)) return failed("The photo didn't come through right. Upload it again.");
  if (youthOn !== null && typeof youthOn !== "boolean") return failed("Pick whether regular youth is still on.");

  if (signUps !== null && !hasRole(editor.me.roles, "owner")) return failed("Only owners can change sign-ups.");

  const existing = id === null ? null : await loadEvent(id);
  if (id !== null && !existing) return failed(GONE);

  const now = new Date();
  // With sign-ups on, their price is the event's cost, so the two never disagree.
  const costed = signUps?.isOpen === true ? { ...values, costNote: signUpCost(signUps) } : values;
  const plan = planSave(costed, intent, existing, now);
  if (plan.kind === "invalid") return { status: "invalid", errors: plan.errors };
  if (plan.kind === "refuse") return failed(plan.message);
  const signUpPlan = signUps && (await planSignUps(existing?.id ?? null, signUps, plan.row.starts_at));
  if (signUpPlan?.kind === "invalid") return { status: "invalid", errors: {}, signUpErrors: signUpPlan.errors };

  const fallback = "Couldn't save the event. Check your connection and try again.";
  const table = await events();
  const exceptId = existing?.id ?? null;
  let saved;
  for (let tries = 1; ; tries++) {
    // A published event keeps its slug, so its page and calendar entry stay put.
    const slug = plan.newSlug ? await pickSlug(plan.row.title, plan.row.starts_at, exceptId) : null;
    saved = existing
      ? await table.update(slug ? { ...plan.row, slug } : plan.row).eq("id", existing.id).select("id, slug").single()
      : await table.insert({ ...plan.row, slug: slug ?? slugify(plan.row.title) }).select("id, slug").single();
    if (saved.error?.code !== TAKEN || !plan.newSlug || tries === SLUG_TRIES) break;
  }
  if (saved.error) return failed(await actionError("Save an event", saved.error, fallback));

  const publishing = existing?.status !== "published";
  const { id: savedId, slug } = saved.data;
  const photoProblem = await setCover(await createClient(), savedId, photoId);
  const signUpProblem = signUpPlan && (await saveSignUps(savedId, signUpPlan));

  const nights = eventNights(plan.row, now);
  const out = plan.row.status === "published";
  const youthProblem = out && youthOn !== null ? await setNights(nights, youthOn, now) : null;
  updateTag("events");
  updateTag("photos");

  let message = savedMessage(plan.row, now, publishing);
  if (!out && youthOn === false && nights.length > 0) {
    message += ` Youth is still on ${nightNames(nights, now)}. Turn it off here when you publish.`;
  }
  // Moving it off a Friday doesn't bring youth back, since that night may be off for its own reason.
  if (existing?.status === "published") {
    message += await leftOff(eventNights(existing, now).filter((night) => !nights.includes(night)), now);
  }
  return { status: "done", id: savedId, slug, state: plan.state, message, photoProblem, youthProblem, signUpProblem };
}

/** Turns regular youth on or off for the nights an event lands on. Says why when it couldn't. */
async function setNights(nights: IsoDate[], on: boolean, now: Date): Promise<string | null> {
  if (nights.length === 0) return null;
  const table = (await createClient()).schema("site").from("nights_off");
  const { error } = on
    ? await table.delete().in("night", nights)
    : await table.upsert(
        nights.map((night) => ({ night })),
        { onConflict: "night", ignoreDuplicates: true },
      );
  if (!error) return null;
  return actionError(
    "Turn youth off or on for an event",
    error,
    `The event saved, but youth on ${nightNames(nights, now)} didn't change. Try again, or change it in Calendar.`,
  );
}

/** A reminder about nights an event left that are still off. The change itself is already saved, so it never fails. */
async function leftOff(nights: IsoDate[], now: Date): Promise<string> {
  try {
    return stillOffNote(await findNightsOff(nights), now);
  } catch (error) {
    await reportPortalError("Look up nights off for an event", error);
    return "";
  }
}

/**
 * A slug from the title that no other event has. The prefix is short
 * enough to find every slug the suffixed ones could run into, since a
 * long title is cut to fit the date.
 */
async function pickSlug(title: string, startsAt: string, exceptId: string | null): Promise<string> {
  const base = slugify(title);
  return uniqueSlug(base, laDateOf(startsAt), await takenSlugs(base.slice(0, 32), exceptId));
}

/** Calls off an event that went out. It stays on the site with a banner, and calendars show it cancelled. */
export async function cancelEvent(id: string, reason: string): Promise<EventActionResult> {
  return change(id, async (event, now) => {
    const plan = planCancel(event, reason, now);
    if (plan.kind !== "write") return failed(plan.message);
    const { error } = await (await events()).update(plan.row).eq("id", event.id);
    return outcome(
      "Cancel an event",
      error,
      "Couldn't cancel the event.",
      `Cancelled. The site and calendars show it called off.${error ? "" : await leftOff(eventNights(event, now), now)}`,
    );
  });
}

/** Puts a cancelled event back on. */
export async function restoreEvent(id: string): Promise<EventActionResult> {
  return change(id, async (event, now) => {
    const plan = planRestore(event, now);
    if (plan.kind === "refuse") return failed(plan.message);
    const { error } = await (await events()).update(plan.row).eq("id", event.id);
    return outcome(
      "Restore an event",
      error,
      "Couldn't put the event back on.",
      "It's back on, on the site and in calendars.",
    );
  });
}

/**
 * Deletes a draft. The database refuses anything that was ever published.
 * Its photo comes down with it, read first since deleting the event lets go
 * of it. Its page is gone after, so the form moves on to Events instead of refreshing.
 */
export async function deleteEvent(id: string): Promise<EventActionResult> {
  return change(
    id,
    async (event, now) => {
      const plan = planRemove(event, now);
      if (plan.kind === "refuse") return failed(plan.message);
      const supabase = await createClient();
      const photo = await currentCover(supabase, event.id);
      const { error } = await (await events()).delete().eq("id", event.id);
      if (!error && photo) await takeDownCover(supabase, photo, "Its draft event was deleted");
      return outcome("Delete an event", error, "Couldn't delete the draft.", "Deleted the draft.");
    },
    { refreshPage: false },
  );
}

async function events() {
  return (await createClient()).schema("site").from("events");
}

async function outcome(
  source: string,
  error: { code?: string; message: string } | null,
  couldnt: string,
  message: string,
): Promise<EventActionResult> {
  if (error) return failed(await actionError(source, error, `${couldnt} Check your connection and try again.`));
  return { status: "done", message };
}

/**
 * The steps around an event's own action: the role check and a fresh read
 * first, then, once it's written, refreshing the public site and the page.
 */
async function change(
  id: string,
  write: (event: EventRow, now: Date) => Promise<EventActionResult>,
  { refreshPage = true } = {},
): Promise<EventActionResult> {
  const editor = await requireRole("site_editor", REFUSAL);
  if ("refused" in editor) return failed(editor.refused);
  const event = await loadEvent(id);
  if (!event) return failed(GONE);

  const result = await write(event, new Date());
  if (result.status === "done") {
    updateTag("events");
    if (refreshPage) refresh();
  }
  return result;
}
