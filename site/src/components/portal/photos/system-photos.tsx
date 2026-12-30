import { TriangleAlertIcon } from "lucide-react";
import { LoadError } from "@/components/portal/load-error";
import { formatDayLabel, laDateOf, todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { photoUrl } from "@/lib/photo-files";
import { reportPortalError } from "@/lib/portal/errors";
import { loadLoosePhotos, loadTakenDown } from "@/lib/portal/photos/queries";
import { supabaseEnv } from "@/lib/supabase/env";
import { DeleteFilesButton, TakePhotoDown } from "./remove-photo";

/**
 * Photos that need tidying on System: ones on no event, and ones that came
 * down with their files still stored. Usually there are none, and then
 * this isn't there at all.
 */
export async function SystemPhotos() {
  let loaded;
  try {
    loaded = await Promise.all([loadLoosePhotos(), loadTakenDown()]);
  } catch (error) {
    await reportPortalError("Load photos to tidy", error);
    return (
      <PhotosSection>
        <LoadError text="Photos couldn't load." />
      </PhotosSection>
    );
  }

  const [loose, { photos, filesLeft }] = loaded;
  const stuck = photos.filter((photo) => filesLeft.has(photo.id));
  if (loose.length === 0 && stuck.length === 0) return null;

  const supabaseUrl = supabaseEnv().url;
  const today = todayInLA();
  // Staging shares production's data, so it takes nothing down.
  const readOnly = readPortalEnv().appEnv === "staging";
  return (
    <PhotosSection>
      <ul className="space-y-6">
        {stuck.map((photo) => (
          <li key={photo.id} className="space-y-3">
            <div className="space-y-1">
              <p className="line-clamp-2 font-medium">{photo.alt}</p>
              <p className="text-sm text-muted-foreground">
                Taken down {formatDayLabel(laDateOf(photo.removedAt), today)}
              </p>
              <p className="flex items-start gap-2 text-sm text-destructive">
                <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                Its files are still stored, so it can still be opened by its link.
              </p>
            </div>
            <DeleteFilesButton id={photo.id} readOnly={readOnly} />
          </li>
        ))}
        {loose.map((photo) => (
          <li key={photo.id} className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- already sized when it was uploaded */}
            <img
              src={photoUrl(supabaseUrl, photo.id, "sm", photo.mimeType)}
              alt=""
              width={photo.width}
              height={photo.height}
              className="aspect-4/3 w-20 shrink-0 rounded-lg bg-muted object-cover"
            />
            <p className="line-clamp-2 min-w-0 flex-1 text-sm">{photo.alt}</p>
            <TakePhotoDown photo={photo} supabaseUrl={supabaseUrl} readOnly={readOnly} />
          </li>
        ))}
      </ul>
    </PhotosSection>
  );
}

function PhotosSection({ children }: { children: React.ReactNode }) {
  return (
    <section aria-labelledby="photos-heading" className="space-y-4">
      <div className="space-y-1">
        <h2 id="photos-heading" className="section-title">
          Photos to tidy
        </h2>
        <p className="text-sm text-muted-foreground">These aren&apos;t on an event, or didn&apos;t fully delete.</p>
      </div>
      {children}
    </section>
  );
}
