"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheckIcon, LoaderCircleIcon, TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetHeader, SheetTitle } from "@/components/portal/ui/sheet";
import { deleteSignUp, setStatus, type SignUpResult } from "@/lib/portal/sign-ups/actions";
import { signUpsHref, type RegistrationStatus } from "@/lib/portal/sign-ups/list";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";

type Step = "unpay" | "cancel" | "delete";

/**
 * What an owner can do with one sign-up. Marking someone paid takes one tap,
 * since it's the everyday step and can be undone. The others ask first.
 */
export function PersonActions({
  id,
  eventId,
  firstName,
  status,
  readOnly,
}: {
  id: string;
  eventId: string;
  firstName: string;
  status: RegistrationStatus;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function run(action: () => Promise<SignUpResult>): Promise<boolean> {
    setFailure(null);
    setDone(null);
    setBusy(true);
    let result: SignUpResult;
    try {
      result = await action();
    } catch {
      result = { status: "failed", message: OFFLINE };
    } finally {
      setBusy(false);
    }
    if (result.status === "failed") setFailure(result.message);
    else {
      setStep(null);
      setDone(result.message);
    }
    return result.status === "done";
  }

  const change = (next: RegistrationStatus) => void run(() => setStatus(id, next));

  function open(next: Step) {
    setFailure(null);
    setDone(null);
    setStep(next);
  }

  const steps: Record<Step, { title: string; text: string; button: string; act: () => void }> = {
    unpay: {
      title: `Take back ${firstName}'s spot?`,
      text: "They go back to their place on the waitlist, and the spot opens up. Use this if the payment didn't come through.",
      button: "Move to the waitlist",
      act: () => change("waitlisted"),
    },
    cancel: {
      title: `Cancel ${firstName}'s sign-up?`,
      text:
        status === "registered"
          ? "Their spot opens up for someone else. The site doesn't tell them, and any refund is up to you."
          : "They come off the waitlist. The site doesn't tell them.",
      button: "Cancel sign-up",
      act: () => change("cancelled"),
    },
    delete: {
      title: `Delete ${firstName}'s sign-up?`,
      text: "Their name, numbers, and answers are gone for good. You can't undo this.",
      button: "Delete",
      act: () =>
        void run(() => deleteSignUp(id)).then((deleted) => {
          if (deleted) router.replace(signUpsHref(eventId, "cancelled"));
        }),
    },
  };
  const shown = step && steps[step];

  const alert = failure && (
    <Alert variant="destructive">
      <TriangleAlertIcon />
      <AlertDescription>{failure}</AlertDescription>
    </Alert>
  );
  const spinner = busy && !step && <LoaderCircleIcon className="animate-spin" aria-hidden />;
  const disabled = readOnly || busy;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {status === "waitlisted" && (
          <Button className="h-11 px-5" disabled={disabled} onClick={() => change("registered")}>
            {spinner}
            {busy && !step ? "Saving…" : "Mark paid"}
          </Button>
        )}
        {status === "registered" && (
          <Button variant="outline" className="h-11 px-5" disabled={disabled} onClick={() => open("unpay")}>
            Not paid after all
          </Button>
        )}
        {status === "cancelled" ? (
          <>
            <Button variant="outline" className="h-11 px-5" disabled={disabled} onClick={() => change("waitlisted")}>
              {spinner}
              {busy && !step ? "Saving…" : "Put back on the waitlist"}
            </Button>
            <Button
              variant="outline"
              className="h-11 px-5 text-destructive hover:text-destructive"
              disabled={disabled}
              onClick={() => open("delete")}
            >
              Delete for good
            </Button>
          </>
        ) : (
          <Button
            variant="outline"
            className="h-11 px-5 text-destructive hover:text-destructive"
            disabled={disabled}
            onClick={() => open("cancel")}
          >
            Cancel sign-up
          </Button>
        )}
      </div>

      {!step && alert}
      <p role="status" className="flex items-center gap-2 text-sm empty:hidden">
        {done && (
          <>
            <CircleCheckIcon className="size-4 shrink-0 text-primary" aria-hidden />
            {done}
          </>
        )}
      </p>

      <Sheet
        open={step !== null}
        onOpenChange={(next) => {
          if (next || busy) return;
          setStep(null);
          setFailure(null);
        }}
      >
        <ResponsiveSheetContent>
          {shown && (
            <>
              <SheetHeader className="pr-12">
                <SheetTitle>{shown.title}</SheetTitle>
                <SheetDescription>{shown.text}</SheetDescription>
              </SheetHeader>
              {alert && <div className="px-4">{alert}</div>}
              <div className="flex flex-col-reverse gap-2 px-4 pt-2 desktop:flex-row desktop:justify-end">
                <SheetClose asChild>
                  <Button variant="outline" className="h-11 px-5" disabled={busy}>
                    Back
                  </Button>
                </SheetClose>
                <Button
                  variant={step === "unpay" ? "default" : "destructive"}
                  className="h-11 px-5"
                  disabled={disabled}
                  onClick={shown.act}
                >
                  {busy && <LoaderCircleIcon className="animate-spin" aria-hidden />}
                  {busy ? "Saving…" : failure ? "Try again" : shown.button}
                </Button>
              </div>
            </>
          )}
        </ResponsiveSheetContent>
      </Sheet>
    </div>
  );
}
