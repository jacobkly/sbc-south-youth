"use client";

import { useState, useTransition } from "react";
import { CircleCheckIcon, LoaderCircleIcon } from "lucide-react";
import { Button } from "@/components/portal/ui/button";
import type { IsoDate } from "@/lib/dates";
import { saveHeadcount, type SaveResult } from "@/lib/portal/attendance/actions";
import {
  checkHeadcount,
  countedHint,
  missingText,
  nightsMissing,
  suggestedNight,
  type Headcount,
  type HeadcountErrors,
  type HeadcountValues,
} from "@/lib/portal/attendance/headcount";
import { focusFirstError, HeadcountFields, type HeadcountChange } from "./headcount-fields";

const PREFIX = "headcount";
const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";

/**
 * Adds a night's count. It starts on the latest Friday without one and moves
 * to the next after each save, so catching up on missed weeks is one count
 * after another.
 */
export function HeadcountForm({
  counts,
  off,
  today,
  readOnly,
}: {
  counts: Headcount[];
  /** Recent Fridays with no youth, which don't need a count. */
  off: readonly IsoDate[];
  /** Today in Los Angeles, worked out on the server. */
  today: IsoDate;
  readOnly: boolean;
}) {
  const nights = counts.map(({ night }) => night);
  const [values, setValues] = useState<HeadcountValues>(() => ({
    night: suggestedNight(today, nights, off),
    total: "",
    note: "",
    combined: false,
  }));
  const [errors, setErrors] = useState<HeadcountErrors>({});
  const [message, setMessage] = useState<{ kind: "saved" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const counted = countedHint(values.night, counts, today);
  const missing = missingText(nightsMissing(today, nights, off), today);

  const change: HeadcountChange = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage(null);
  };

  function showErrors(found: HeadcountErrors) {
    setErrors(found);
    focusFirstError(PREFIX, found);
  }

  function submit() {
    setMessage(null);
    const check = checkHeadcount(values, today);
    const found: HeadcountErrors = check.ok ? {} : { ...check.errors };
    // A night has one count, so a second is a fix to the first.
    if (!found.night && counted) found.night = counted;
    if (found.night || found.total || found.note) {
      showErrors(found);
      return;
    }

    startTransition(async () => {
      let result: SaveResult;
      try {
        result = await saveHeadcount(null, values);
      } catch {
        result = { status: "failed", message: OFFLINE };
      }
      if (result.status === "invalid") {
        showErrors(result.errors);
        return;
      }
      if (result.status === "failed") {
        setMessage({ kind: "error", text: result.message });
        return;
      }
      const saved = values.night.trim();
      const next = suggestedNight(today, [...nights, saved], off);
      setValues({ night: next, total: "", note: "", combined: false });
      setMessage({ kind: "saved", text: result.message });
      // Ready for the next night's number.
      document.getElementById(`${PREFIX}-total`)?.focus();
    });
  }

  return (
    <section aria-labelledby="add-heading" className="space-y-6">
      <div className="space-y-1">
        <h2 id="add-heading" className="section-title">
          Add a night
        </h2>
        {missing && <p className="font-medium text-info">{missing}</p>}
      </div>
      <form
        noValidate
        className="space-y-7"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-7 sm:grid-cols-2">
          <HeadcountFields
            prefix={PREFIX}
            values={values}
            errors={errors}
            nightHint={counted ?? undefined}
            today={today}
            disabled={readOnly}
            onChange={change}
          />
        </div>
        <div className="space-y-3">
          <Button type="submit" size="lg" className="w-full" disabled={readOnly || pending}>
            {pending && <LoaderCircleIcon className="animate-spin" aria-hidden />}
            {pending ? "Saving…" : "Save count"}
          </Button>
          {message?.kind === "error" && (
            <p role="alert" className="text-sm text-destructive">
              {message.text}
            </p>
          )}
          {message?.kind === "saved" && (
            <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
              <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-good" aria-hidden />
              {message.text}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
