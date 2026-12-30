"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheckIcon, LoaderCircleIcon, MessageSquareTextIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetHeader, SheetTitle } from "@/components/portal/ui/sheet";
import { deleteSignUp, setPaid, setStatus, type SignUpResult } from "@/lib/portal/sign-ups/actions";
import { signUpsHref, type Group, type RegistrationStatus } from "@/lib/portal/sign-ups/list";
import type { Reminder } from "@/lib/portal/sign-ups/remind";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";

type Step = "missing" | "takeBack" | "cancel" | "delete";

/**
 * What an owner can do with one sign-up. The everyday steps, like seeing the
 * money or giving someone a spot, take one tap and can be undone. Anything
 * that costs someone their spot asks first.
 */
export function PersonActions({
  id,
  eventId,
  firstName,
  group,
  hasSpot,
  putBackTo,
  room,
  reminder,
  readOnly,
}: {
  id: string;
  eventId: string;
  firstName: string;
  group: Group;
  /** Whether they hold one of the event's spots. */
  hasSpot: boolean;
  /** Where a cancelled person lands when they're put back. */
  putBackTo: RegistrationStatus;
  /** Whether a spot is left to give. */
  room: boolean;
  reminder: Reminder | null;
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
  const markPaid = (paid: boolean) => void run(() => setPaid(id, paid));

  function open(next: Step) {
    setFailure(null);
    setDone(null);
    setStep(next);
  }

  const steps: Record<Step, { title: string; text: string; button: string; act: () => void }> = {
    missing: {
      title: `Can't find ${firstName}'s payment?`,
      text: hasSpot
        ? "They move to Not paid, and their spot opens up. The site doesn't tell them, so send a reminder after."
        : "They move to Not paid and come off the waitlist. The site doesn't tell them, so send a reminder after.",
      button: "Move to Not paid",
      act: () => change("unpaid"),
    },
    takeBack: {
      title: `Take back ${firstName}'s spot?`,
      text: "They move to Not paid, and the spot opens up for someone else. The site doesn't tell them.",
      button: "Take back the spot",
      act: () => change("unpaid"),
    },
    cancel: {
      title: `Cancel ${firstName}'s sign-up?`,
      text: hasSpot
        ? `Their spot opens up for someone else. The site doesn't tell them${group === "going" ? "." : ", and any refund is up to you."}`
        : "They come off the list. The site doesn't tell them.",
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
  const disabled = readOnly || busy;
  const noSpot = disabled || (!hasSpot && !room);
  const waiting = busy && !step;
  const full = !hasSpot && !room && group !== "cancelled";

  // The last button has a row to itself on a phone when nothing else shares it.
  const alone = group === "waitlisted" || group === "going" || group === "cancelled";
  const main: { label: string; act: () => void; disabled: boolean } | null =
    group === "check" || group === "owes" || group === "unpaid"
      ? { label: "Got the money", act: () => markPaid(true), disabled: noSpot }
      : group === "waitlisted"
        ? { label: "Give them a spot", act: () => change("registered"), disabled: noSpot }
        : group === "cancelled"
          ? { label: "Put them back", act: () => change(putBackTo), disabled }
          : null;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {main && (
          <Button className="col-span-2" disabled={main.disabled} onClick={main.act}>
            {waiting && <LoaderCircleIcon className="animate-spin" aria-hidden />}
            {waiting ? "Saving…" : main.label}
          </Button>
        )}
        {group === "check" && (
          <Button variant="outline" disabled={disabled} onClick={() => open("missing")}>
            Can&apos;t find it
          </Button>
        )}
        {(group === "owes" || group === "unpaid") && reminder && (
          <Button asChild variant="outline" className="col-span-2">
            <a href={reminder.href}>
              <MessageSquareTextIcon aria-hidden />
              {reminder.toParent ? "Remind their parent" : "Remind them"}
            </a>
          </Button>
        )}
        {group === "unpaid" && (
          <Button variant="outline" disabled={noSpot} onClick={() => change("registered")}>
            Give a spot
          </Button>
        )}
        {group === "owes" && (
          <Button variant="outline" disabled={disabled} onClick={() => open("takeBack")}>
            Take back spot
          </Button>
        )}
        {group === "paid" && (
          <Button variant="outline" disabled={disabled} onClick={() => markPaid(false)}>
            Not paid after all
          </Button>
        )}
        <Button
          variant="outline"
          className={cn("text-destructive hover:text-destructive", alone && "col-span-2")}
          disabled={disabled}
          onClick={() => open(group === "cancelled" ? "delete" : "cancel")}
        >
          {group === "cancelled" ? "Delete for good" : "Cancel sign-up"}
        </Button>
      </div>

      {full && (
        <p className="text-sm text-muted-foreground">
          Every spot is taken. Free one up, or raise the number of spots in Settings.
        </p>
      )}
      {!step && alert}
      <p role="status" className="flex items-center gap-2 text-sm empty:hidden">
        {done && (
          <>
            <CircleCheckIcon className="size-4 shrink-0 text-good" aria-hidden />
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
              <SheetHeader>
                <SheetTitle>{shown.title}</SheetTitle>
                <SheetDescription>{shown.text}</SheetDescription>
              </SheetHeader>
              {alert && <div className="px-5">{alert}</div>}
              <div className="flex flex-col-reverse gap-2 px-5 pt-2 desktop:flex-row desktop:justify-end">
                <SheetClose asChild>
                  <Button variant="outline" disabled={busy}>
                    Back
                  </Button>
                </SheetClose>
                <Button
                  variant={step === "cancel" || step === "delete" ? "destructive" : "default"}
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
