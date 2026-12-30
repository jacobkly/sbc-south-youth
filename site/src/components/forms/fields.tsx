"use client";

import Link from "next/link";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { HONEYPOT_FIELD } from "@/lib/forms/guard";

/*
 * Form controls for the site's forms: native inputs, styled. Text is at
 * least 16 px so iOS doesn't zoom in, and every tap target is 44 px.
 * A field with a problem points at its message with `aria-describedby`
 * and is marked with `aria-invalid`, or `data-invalid` on a choice, where
 * ARIA puts it on the group.
 */

const labelClasses = "block font-semibold";
const outline = "outline-3 outline-transparent focus-visible:outline-accent";
const inputClasses = `mt-2 block w-full rounded-box border border-line-strong bg-surface px-4 text-body aria-[invalid=true]:border-danger ${outline}`;

/** "(optional)" after a label, so nobody has to guess what a star means. */
function Optional() {
  return <span className="font-normal text-muted"> (optional)</span>;
}

/**
 * A field's problem, in words and not just color. On phones the first one
 * takes the focus after a failed send, instead of its field, so a screen
 * reader reads it and the keyboard stays down.
 */
function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} tabIndex={-1} data-field-error className="mt-2 font-medium text-danger outline-hidden">
      {children}
    </p>
  );
}

type FieldProps = { label: string; error?: string; hint?: string; optional?: boolean };

function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  return ids.filter(Boolean).join(" ") || undefined;
}

/** A label over its control, with a hint between them and any problem below. */
function Field({ id, label, optional, hint, error, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="w-full">
      <label htmlFor={id} className={labelClasses}>
        {label}
        {optional && <Optional />}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-small text-muted">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

/** A one-line text field. */
export function TextField({ label, error, hint, optional, ...input }: FieldProps & ComponentProps<"input">) {
  const id = useId();
  return (
    <Field id={id} label={label} optional={optional} hint={hint} error={error}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        className={`${inputClasses} h-14`}
        {...input}
      />
    </Field>
  );
}

/**
 * A multi-line field with a soft limit. It counts down near the limit and
 * turns red past it, instead of cutting off a paste.
 */
export function TextArea({
  label,
  error,
  hint,
  optional,
  limit,
  defaultValue,
  rows,
  ...textarea
}: FieldProps & ComponentProps<"textarea"> & { limit: number; defaultValue?: string }) {
  const id = useId();
  const [length, setLength] = useState(defaultValue?.length ?? 0);
  const left = limit - length;

  return (
    <Field id={id} label={label} optional={optional} hint={hint} error={error}>
      <textarea
        id={id}
        defaultValue={defaultValue}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hint && `${id}-hint`, error && `${id}-error`)}
        // Counted like the server counts it: trimmed, with one character per line break.
        onChange={(event) => setLength(event.currentTarget.value.trim().length)}
        className={`${inputClasses} ${rows ? "" : "min-h-36"} resize-y py-3.5 leading-normal`}
        {...textarea}
      />
      {left < limit * 0.2 && (
        <p aria-hidden className={`mt-2 text-small tabular-nums ${left < 0 ? "font-semibold text-danger" : "text-muted"}`}>
          {left < 0 ? `${-left} over` : `${left} left`}
        </p>
      )}
    </Field>
  );
}

const choiceClasses =
  "flex min-h-14 cursor-pointer items-center gap-3 rounded-box border border-line-strong px-4 py-3 leading-snug has-checked:border-accent has-checked:bg-picked has-focus-visible:outline-3 has-focus-visible:outline-accent has-data-invalid:border-danger";
const markClasses = "size-5.5 shrink-0 accent-accent outline-hidden";

/** Pick one. `onValueChange` hears each pick. */
export function Choices({
  legend,
  name,
  choices,
  error,
  onValueChange,
}: {
  legend: string;
  name: string;
  choices: readonly { value: string; label: string }[];
  error?: string;
  onValueChange?: (value: string) => void;
}) {
  const id = useId();
  return (
    <fieldset className="w-full">
      <legend className={labelClasses}>{legend}</legend>
      <div className={`mt-2 grid gap-3 ${choices.length === 2 ? "grid-cols-2" : "sm:grid-cols-3"}`}>
        {choices.map((choice) => (
          <label key={choice.value} className={choiceClasses}>
            <input
              type="radio"
              name={name}
              value={choice.value}
              onChange={(event) => onValueChange?.(event.currentTarget.value)}
              data-invalid={error ? "" : undefined}
              aria-describedby={error && `${id}-error`}
              className={markClasses}
            />
            {choice.label}
          </label>
        ))}
      </div>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </fieldset>
  );
}

/** One yes. */
export function Checkbox({ label, error, ...input }: { label: string; error?: string } & ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="w-full">
      <label className={choiceClasses}>
        <input
          type="checkbox"
          data-invalid={error ? "" : undefined}
          aria-describedby={error && `${id}-error`}
          className={markClasses}
          {...input}
        />
        {label}
      </label>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

/**
 * A field people never see but form-filling bots do. It's moved off
 * screen rather than hidden, since some bots skip hidden fields.
 */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute top-0 -left-[10000px] size-px overflow-hidden">
      <label>
        Leave this empty
        <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

/** What the answers are for, and a link to the Privacy page. */
export function PrivacyNote({ children }: { children: ReactNode }) {
  return (
    <p className="text-small text-muted">
      {children}{" "}
      <Link href="/privacy" className="text-fg underline underline-offset-4">
        Privacy
      </Link>
    </p>
  );
}
