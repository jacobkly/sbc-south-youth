"use server";

import { refresh, updateTag } from "next/cache";
import { formatMonthDay } from "@/lib/dates";
import { requireRole } from "@/lib/portal/auth/require-role";
import { actionError } from "@/lib/portal/errors";
import { createClient } from "@/lib/supabase/server";
import { canChange } from "./nights";

export type NightResult = { status: "failed" | "done"; message: string };

const failed = (message: string): NightResult => ({ status: "failed", message });
/** Postgres's code for a unique value that's already there. */
const TAKEN = "23505";

/**
 * Turns youth off for one night, or back on. It runs as the signed-in site
 * editor, so RLS checks it again. The site's calendar shows it on its next
 * load.
 */
export async function setNight(date: string, on: boolean): Promise<NightResult> {
  const editor = await requireRole("site_editor", "You need the Events role to change the calendar.");
  if ("refused" in editor) return failed(editor.refused);
  if (!canChange(date, new Date()) || typeof on !== "boolean") return failed("Pick one of the coming nights.");

  const nights = (await createClient()).schema("site").from("nights_off");
  const { error } = on ? await nights.delete().eq("night", date) : await nights.insert({ night: date });
  // Someone else turned it off first, which is what this wanted.
  if (error && error.code !== TAKEN) {
    return failed(
      await actionError("Turn youth off or on", error, "Couldn't save that night. Check your connection and try again."),
    );
  }

  updateTag("events");
  refresh();
  return { status: "done", message: on ? `Youth is on for ${formatMonthDay(date)}.` : `No youth on ${formatMonthDay(date)}.` };
}
