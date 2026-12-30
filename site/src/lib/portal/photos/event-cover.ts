import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { reportPortalError } from "@/lib/portal/errors";
import { deleteFolder } from "./files";

/**
 * An event's one photo. A photo belongs to its event and nowhere else, so
 * one that's swapped out or taken off comes down for good, files and all.
 * Anything that doesn't come down shows on an owner's System screen.
 */

type Supabase = SupabaseClient<Database>;

/** Postgres's answer for a photo that's already down. */
const ALREADY_DOWN = "55000";

/** The id of the photo on an event, or null. */
export async function currentCover(supabase: Supabase, eventId: string): Promise<string | null> {
  const { data, error } = await supabase
    .schema("site")
    .from("photos")
    .select("id")
    .eq("status", "published")
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/** Takes a photo down and deletes its files. False when it's still up. */
export async function takeDownCover(supabase: Supabase, id: string, reason: string): Promise<boolean> {
  const { error } = await supabase.schema("site").rpc("remove_photo", { p_id: id, p_reason: reason });
  if (error && error.code !== ALREADY_DOWN) {
    await reportPortalError("Take an event's photo down", error);
    return false;
  }
  await deleteFolder(supabase, id);
  return true;
}

/**
 * Makes an event's photo the one its editor saved, or none. The event is
 * already saved by now, so a problem comes back in words beside that.
 */
export async function setCover(supabase: Supabase, eventId: string, photoId: string | null): Promise<string | null> {
  try {
    const current = await currentCover(supabase, eventId);
    if (current === photoId) return null;

    if (photoId === null) {
      const down = current === null || (await takeDownCover(supabase, current, "Taken off its event"));
      return down ? null : "The event saved, but its photo didn't come off. Save it again.";
    }

    // Only a photo that's up and not in use. The trigger takes the old one off the event in the same write.
    const { data, error } = await supabase
      .schema("site")
      .from("photos")
      .update({ event_id: eventId })
      .eq("id", photoId)
      .eq("status", "published")
      .is("event_id", null)
      .is("post_id", null)
      .is("spot", null)
      .select("id");
    if (error) throw error;
    if (data.length === 0) return "The event saved, but that photo isn't there anymore. Upload it again.";

    // It's off the site already. One that doesn't come down waits on System.
    if (current) await takeDownCover(supabase, current, "Replaced with another photo");
    return null;
  } catch (error) {
    await reportPortalError("Save an event's photo", error);
    return "The event saved, but its photo didn't. Save it again.";
  }
}
