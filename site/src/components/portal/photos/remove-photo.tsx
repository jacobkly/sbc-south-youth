"use client";

import { useState } from "react";
import { LoaderCircleIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react";
import { describedBy, FormField } from "@/components/portal/form-field";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from "@/components/portal/ui/sheet";
import { Textarea } from "@/components/portal/ui/textarea";
import { photoUrl } from "@/lib/photo-files";
import { deletePhotoFiles, removePhoto } from "@/lib/portal/photos/actions";
import type { PhotoRef } from "@/lib/portal/photos/queries";
import { checkReason, REASON_MAX, type RemovalResult } from "@/lib/portal/photos/schema";
import type { PhotoActionResult } from "@/lib/portal/photos/upload";

const REASON_ID = "photo-reason";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";

/**
 * "Take it down" on a photo that isn't being edited with its event: one on
 * an event that's over or cancelled, or one that's on no event at all.
 */
export function TakePhotoDown({
  photo,
  supabaseUrl,
  readOnly,
}: {
  photo: PhotoRef;
  supabaseUrl: string;
  readOnly: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <Button type="button" variant="outline" disabled={readOnly} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Take it down
      </Button>
      <Sheet open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <ResponsiveSheetContent>
          <RemovePhoto
            photo={photo}
            thumbnail={photoUrl(supabaseUrl, photo.id, "sm", photo.mimeType)}
            busy={busy}
            setBusy={setBusy}
            onClose={() => setOpen(false)}
          />
        </ResponsiveSheetContent>
      </Sheet>
    </>
  );
}

/** Why it's coming down, kept with who took it down. */
function RemovePhoto({
  photo,
  thumbnail,
  busy,
  setBusy,
  onClose,
}: {
  photo: PhotoRef;
  thumbnail: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    const checked = checkReason(reason);
    if (!checked.ok) {
      setReasonError(checked.error);
      document.getElementById(REASON_ID)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    let result: RemovalResult;
    try {
      result = await removePhoto({ id: photo.id, reason: checked.reason, messageId: null });
    } catch {
      result = { status: "failed", message: OFFLINE };
    } finally {
      setBusy(false);
    }
    // Once it's down, the sheet closes even with its files left. System lists those.
    if (result.status === "failed") setError(result.message);
    else onClose();
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>Take this photo down?</SheetTitle>
        <SheetDescription>
          It comes off the site and its files are deleted. Who took it down and why are kept for 2 years.
        </SheetDescription>
      </SheetHeader>

      <form
        className="space-y-6 px-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void remove();
        }}
      >
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- already sized when it was uploaded */}
          <img src={thumbnail} alt="" className="size-16 shrink-0 rounded-md bg-muted object-cover" />
          <p className="line-clamp-3 min-w-0 text-sm text-muted-foreground">{photo.alt}</p>
        </div>

        <FormField
          id={REASON_ID}
          label="Why it's coming down"
          hint="Like “A parent asked” or “Out of focus”. Don't name anyone."
          error={reasonError}
        >
          <Textarea
            id={REASON_ID}
            rows={2}
            autoCapitalize="sentences"
            maxLength={REASON_MAX}
            className="min-h-16"
            value={reason}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={describedBy(REASON_ID, reasonError, true)}
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError(undefined);
            }}
          />
        </FormField>

        {error && (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 desktop:flex-row desktop:justify-end">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            Keep it
          </Button>
          <Button type="submit" variant="destructive" disabled={busy}>
            {busy ? <LoaderCircleIcon className="animate-spin" aria-hidden /> : <Trash2Icon aria-hidden />}
            {busy ? "Taking it down…" : "Take it down"}
          </Button>
        </div>
      </form>
    </>
  );
}

/** Deletes the files a photo left behind when it came down. */
export function DeleteFilesButton({ id, readOnly }: { id: string; readOnly: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    let result: PhotoActionResult;
    try {
      result = await deletePhotoFiles(id);
    } catch {
      result = { status: "failed", message: OFFLINE };
    } finally {
      setBusy(false);
    }
    if (result.status === "failed") setError(result.message);
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        disabled={readOnly || busy}
        onClick={() => void run()}
      >
        {busy ? <LoaderCircleIcon className="animate-spin" aria-hidden /> : <Trash2Icon aria-hidden />}
        {busy ? "Deleting…" : "Delete its files"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
