import "server-only";
import { photoFromRow } from "@/lib/content/photos";
import type { Photo } from "@/lib/content/types";
import type { PhotoType } from "@/lib/photo-files";
import { supabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isId } from "./schema";

/**
 * The photos on events, and the ones that came down, as the signed-in
 * person. RLS lets only
 * site editors list photos, and the Messages role see the ones taken down
 * for a request, so anyone else gets nothing.
 */

/** A photo with what it takes to show it. */
export type PhotoRef = { id: string; alt: string; width: number; height: number; mimeType: PhotoType };

const REF = "id, alt, width, height, mime_type";

function photoRef(row: { id: string; alt: string; width: number; height: number; mime_type: string }): PhotoRef {
  // The database allows only these two types.
  return { id: row.id, alt: row.alt, width: row.width, height: row.height, mimeType: row.mime_type as PhotoType };
}

/** The photo on an event, for its editor and its page here. Drafts can have one too. */
export async function loadEventPhoto(eventId: string): Promise<PhotoRef | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("photos")
    .select(REF)
    .eq("status", "published")
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw error;
  return data && photoRef(data);
}

/**
 * Photos that are up but not on any event, newest first: ones uploaded
 * and never saved, and ones from before photos belonged to events.
 */
export async function loadLoosePhotos(): Promise<PhotoRef[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("photos")
    .select(REF)
    .eq("status", "published")
    .is("event_id", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(photoRef);
}

/** A photo the way the site shows it, for the editor's preview, before the event is saved with it. */
export async function loadPhoto(photoId: string): Promise<Photo | undefined> {
  if (!isId(photoId)) return undefined;
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("photos")
    .select(REF)
    .eq("status", "published")
    .eq("id", photoId)
    .maybeSingle();
  if (error) throw error;
  return data ? photoFromRow(data, supabaseEnv().url) : undefined;
}

export type TakenDownPhoto = {
  id: string;
  alt: string;
  removedAt: string;
  removedBy: string | null;
  reason: string;
  messageId: string | null;
};

const TOMBSTONE = "id, alt, removed_at, removed_by, removed_reason, takedown_message_id";

type TombstoneRow = {
  id: string;
  alt: string;
  removed_at: string | null;
  removed_by: string | null;
  removed_reason: string | null;
  takedown_message_id: string | null;
};

function tombstone(row: TombstoneRow): TakenDownPhoto {
  return {
    id: row.id,
    alt: row.alt,
    // A photo that's down always has both.
    removedAt: row.removed_at ?? "",
    removedBy: row.removed_by,
    reason: row.removed_reason ?? "",
    messageId: row.takedown_message_id,
  };
}

/** How many tombstones System lists. Older ones are still in Activity. */
const TAKEN_DOWN_LIMIT = 20;

/**
 * The photos taken down most recently, and which of all of them still
 * have files to delete.
 */
export async function loadTakenDown(): Promise<{ photos: TakenDownPhoto[]; filesLeft: Set<string> }> {
  const supabase = await createClient();
  const [photos, left] = await Promise.all([
    supabase
      .schema("site")
      .from("photos")
      .select(TOMBSTONE)
      .eq("status", "removed")
      .order("removed_at", { ascending: false })
      .limit(TAKEN_DOWN_LIMIT),
    supabase.schema("site").rpc("photos_with_files_left"),
  ]);
  if (photos.error) throw photos.error;
  if (left.error) throw left.error;
  // One with files left goes on the list even when it's older than the rest.
  const listed = new Set(photos.data.map(({ id }) => id));
  const older = left.data.filter(({ id }) => !listed.has(id)).map(({ id }) => id);
  const extra = older.length
    ? await supabase.schema("site").from("photos").select(TOMBSTONE).in("id", older)
    : { data: [], error: null };
  if (extra.error) throw extra.error;
  return {
    photos: [...photos.data, ...extra.data].map(tombstone),
    filesLeft: new Set(left.data.map(({ id }) => id)),
  };
}

/** The photos taken down for one takedown request, which the Messages role can see. */
export async function loadTakedownPhotos(messageId: string): Promise<TakenDownPhoto[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("site")
    .from("photos")
    .select(TOMBSTONE)
    .eq("takedown_message_id", messageId)
    .order("removed_at", { ascending: false });
  if (error) throw error;
  return data.map(tombstone);
}
