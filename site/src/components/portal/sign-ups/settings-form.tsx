"use client";

import { useState } from "react";
import { CircleCheckIcon, LoaderCircleIcon, TriangleAlertIcon } from "lucide-react";
import { describedBy, FormField } from "@/components/portal/form-field";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { Input } from "@/components/portal/ui/input";
import { Label } from "@/components/portal/ui/label";
import { Switch } from "@/components/portal/ui/switch";
import { Textarea } from "@/components/portal/ui/textarea";
import type { IsoDate } from "@/lib/dates";
import { saveSettings, type SettingsResult } from "@/lib/portal/sign-ups/actions";
import { checkSettings, type SettingsErrors, type SettingsValues } from "@/lib/portal/sign-ups/settings";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";
const IDS = { spots: "sign-up-spots", minAge: "sign-up-age", closesOn: "sign-up-closes", howToPay: "sign-up-pay" };
const ORDER = ["spots", "minAge", "closesOn", "howToPay"] as const;

/** An event's sign-ups: whether they're open, how many spots, who can come, the last day, and how to pay. */
export function SettingsForm({
  eventId,
  startsAt,
  lastDay,
  taken,
  initial,
  readOnly,
}: {
  eventId: string;
  startsAt: string;
  /** The day the event starts, the latest day sign-ups can close. */
  lastDay: IsoDate;
  taken: number;
  initial: SettingsValues;
  readOnly: boolean;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof SettingsValues>(field: K, value: SettingsValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    // Turning sign-ups off also settles a missing "how to pay".
    setErrors((current) => ({ ...current, [field === "isOpen" ? "howToPay" : field]: undefined }));
    setFailure(null);
    setSaved(null);
  }

  function showErrors(found: SettingsErrors) {
    setErrors(found);
    const first = ORDER.find((field) => found[field]);
    if (first) document.getElementById(IDS[first])?.focus();
  }

  async function save() {
    setFailure(null);
    setSaved(null);
    const check = checkSettings(values, startsAt, taken);
    if (!check.ok) return showErrors(check.errors);
    setBusy(true);
    let result: SettingsResult;
    try {
      result = await saveSettings(eventId, values);
    } catch {
      result = { status: "failed", message: OFFLINE };
    } finally {
      setBusy(false);
    }
    if (result.status === "invalid") showErrors(result.errors);
    else if (result.status === "failed") setFailure(result.message);
    else setSaved(result.message);
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <fieldset disabled={readOnly || busy} className="min-w-0 space-y-6">
        <Label
          htmlFor="sign-up-open"
          className="min-h-11 cursor-pointer items-start justify-between gap-3 rounded-xl border bg-card px-4 py-3 leading-snug font-normal"
        >
          <span className="min-w-0 space-y-0.5">
            <span id="sign-up-open-title" className="block text-base font-medium desktop:text-sm">
              Take sign-ups
            </span>
            <span id="sign-up-open-hint" className="block text-sm text-muted-foreground">
              Puts a sign-up button on the event&apos;s page.
            </span>
          </span>
          <Switch
            id="sign-up-open"
            className="mt-0.5"
            checked={values.isOpen}
            disabled={readOnly || busy}
            aria-labelledby="sign-up-open-title"
            aria-describedby="sign-up-open-hint"
            onCheckedChange={(checked) => set("isOpen", checked)}
          />
        </Label>

        <div className="grid grid-cols-2 items-start gap-4">
          <FormField
            id={IDS.spots}
            label="Spots"
            error={errors.spots}
            hint={taken > 0 ? `${taken} taken so far.` : "Only people who paid take one."}
          >
            <Input
              id={IDS.spots}
              className="h-11"
              inputMode="numeric"
              autoComplete="off"
              placeholder="40"
              value={values.spots}
              aria-invalid={errors.spots ? true : undefined}
              aria-describedby={describedBy(IDS.spots, errors.spots, true)}
              onChange={(event) => set("spots", event.target.value)}
            />
          </FormField>
          <FormField id={IDS.minAge} label="Youngest age" error={errors.minAge}>
            <Input
              id={IDS.minAge}
              className="h-11"
              inputMode="numeric"
              autoComplete="off"
              value={values.minAge}
              aria-invalid={errors.minAge ? true : undefined}
              aria-describedby={describedBy(IDS.minAge, errors.minAge)}
              onChange={(event) => set("minAge", event.target.value)}
            />
          </FormField>
        </div>

        <FormField
          id={IDS.closesOn}
          label="Last day to sign up"
          optional
          error={errors.closesOn}
          hint="Leave it empty to take sign-ups until the event starts."
        >
          <Input
            id={IDS.closesOn}
            type="date"
            className="h-11"
            max={lastDay}
            value={values.closesOn}
            aria-invalid={errors.closesOn ? true : undefined}
            aria-describedby={describedBy(IDS.closesOn, errors.closesOn, true)}
            onChange={(event) => set("closesOn", event.target.value)}
          />
        </FormField>

        <FormField
          id={IDS.howToPay}
          label="How to pay"
          error={errors.howToPay}
          hint="People see this right after they sign up. Say how much, where to send it, and what name to put on it."
        >
          <Textarea
            id={IDS.howToPay}
            rows={4}
            value={values.howToPay}
            aria-invalid={errors.howToPay ? true : undefined}
            aria-describedby={describedBy(IDS.howToPay, errors.howToPay, true)}
            onChange={(event) => set("howToPay", event.target.value)}
          />
        </FormField>
      </fieldset>

      {failure && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Button type="submit" className="h-11 px-5" disabled={readOnly || busy}>
          {busy && <LoaderCircleIcon className="animate-spin" aria-hidden />}
          {busy ? "Saving…" : "Save"}
        </Button>
        <p role="status" className="flex items-center gap-2 text-sm">
          {saved && (
            <>
              <CircleCheckIcon className="size-4 shrink-0 text-primary" aria-hidden />
              {saved}
            </>
          )}
        </p>
      </div>
    </form>
  );
}
