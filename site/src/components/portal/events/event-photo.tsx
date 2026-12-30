"use client";

import { TriangleAlertIcon, XIcon } from "lucide-react";
import { FormField } from "@/components/portal/form-field";
import { PhotoUploader, UploadIcon, type AddedPhoto } from "@/components/portal/photos/photo-upload";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { photoUrl } from "@/lib/photo-files";

const ID = "event-photo";

/** An event's photo in its editor: upload one, swap it, or take it off. It counts once the event is saved. */
export function EventPhoto({
  photo,
  supabaseUrl,
  disabled,
  onChange,
}: {
  photo: AddedPhoto | null;
  supabaseUrl: string;
  disabled: boolean;
  onChange: (photo: AddedPhoto | null) => void;
}) {
  return (
    <FormField
      id={ID}
      label="Photo"
      optional
      group
      hint="Shows on the event's page and in lists. Without one, the site draws its own art."
    >
      <div role="group" aria-labelledby={`${ID}-label`} aria-describedby={`${ID}-hint`} className="space-y-3">
        <PhotoUploader
          description="It goes on this event when you save."
          submitLabel="Add photo"
          onAdded={(added) => onChange(added)}
        >
          {({ choose, busy, problem }) => (
            <>
              {photo && (
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- already sized when it was uploaded */}
                  <img
                    src={photoUrl(supabaseUrl, photo.id, "sm", photo.mimeType)}
                    alt=""
                    width={photo.width}
                    height={photo.height}
                    className="aspect-4/3 w-24 shrink-0 rounded-lg bg-muted object-cover"
                  />
                  <p className="line-clamp-3 min-w-0 flex-1 text-sm text-muted-foreground">{photo.alt}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0"
                    disabled={disabled || busy !== null}
                    onClick={() => onChange(null)}
                  >
                    <XIcon aria-hidden />
                    <span className="sr-only">Remove the photo</span>
                  </Button>
                </div>
              )}
              <Button type="button" variant="outline" disabled={disabled || busy !== null} onClick={choose}>
                <UploadIcon busy={busy} />
                {busy === "processing" ? "Preparing…" : photo ? "Upload another" : "Upload"}
              </Button>
              {problem && (
                <Alert variant="destructive">
                  <TriangleAlertIcon />
                  <AlertDescription>{problem}</AlertDescription>
                </Alert>
              )}
            </>
          )}
        </PhotoUploader>
      </div>
    </FormField>
  );
}
