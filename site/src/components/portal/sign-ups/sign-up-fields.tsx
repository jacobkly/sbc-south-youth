"use client";

import { SWITCH_ROW } from "@/components/portal/choices";
import { describedBy, FormField } from "@/components/portal/form-field";
import { Input } from "@/components/portal/ui/input";
import { Label } from "@/components/portal/ui/label";
import { Switch } from "@/components/portal/ui/switch";
import { Textarea } from "@/components/portal/ui/textarea";
import type { IsoDate } from "@/lib/dates";
import type { SettingsErrors, SettingsValues } from "@/lib/portal/sign-ups/settings";

const IDS = {
  price: "sign-up-price",
  howToPay: "sign-up-pay",
  spots: "sign-up-spots",
  minAge: "sign-up-age",
  closesOn: "sign-up-closes",
};
const ORDER = ["price", "howToPay", "spots", "minAge", "closesOn"] as const;

/** The id of the first field with something wrong, to focus. */
export function firstSignUpError(errors: SettingsErrors): string | null {
  const first = ORDER.find((field) => errors[field]);
  return first ? IDS[first] : null;
}

/** What the sign-up form can also ask. Names, phones, and a parent's yes are always asked. */
const QUESTIONS = [
  { field: "askEmergency", title: "Emergency contact", hint: "Who to call if something happens." },
  { field: "askFood", title: "Food", hint: "Allergies or anything they can't eat." },
  { field: "askOther", title: "Anything else", hint: "A blank box for whatever leaders should know." },
] as const;

/** Whether people need to sign up for an event. */
export function SignUpSwitch({
  on,
  taken,
  disabled,
  onChange,
}: {
  on: boolean;
  /** How many people already have a spot. */
  taken: number;
  disabled: boolean;
  onChange: (on: boolean) => void;
}) {
  const have = taken === 1 ? "The person who signed up stays" : `The ${taken} people who signed up stay`;
  return (
    <SwitchRow
      id="sign-up-open"
      title="People need to sign up"
      hint={
        !on && taken > 0
          ? `The site won't take any more. ${have} under Sign-ups.`
          : "Puts a sign-up button on the site. Who signs up shows here, under Sign-ups."
      }
      checked={on}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

/** What it costs, who can come, and what the form asks, once people need to sign up. */
export function SignUpFields({
  values,
  errors,
  lastDay,
  taken,
  disabled,
  onChange: set,
}: {
  values: SettingsValues;
  errors: SettingsErrors;
  /** The day the event starts, the latest day sign-ups can close. */
  lastDay: IsoDate | undefined;
  taken: number;
  disabled: boolean;
  onChange: <K extends keyof SettingsValues>(field: K, value: SettingsValues[K]) => void;
}) {
  return (
    <>
      <FormField id={IDS.price} label="Price for each person" optional hint="Leave it empty if it's free." error={errors.price}>
        <div className="relative">
          <span
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          >
            $
          </span>
          <Input
            id={IDS.price}
            inputMode="decimal"
            autoComplete="off"
            className="pl-8"
            value={values.price}
            aria-invalid={errors.price ? true : undefined}
            aria-describedby={describedBy(IDS.price, errors.price, true)}
            onChange={(event) => set("price", event.target.value)}
          />
        </div>
      </FormField>

      {values.price.trim() !== "" && (
        <FormField
          id={IDS.howToPay}
          label="How to pay"
          error={errors.howToPay}
          hint="People see this right after they sign up. Say where to send it, and that cash works too if it does."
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
      )}

      <div className="grid grid-cols-2 items-start gap-4">
        <FormField
          id={IDS.spots}
          label="Spots"
          optional
          error={errors.spots}
          hint={taken > 0 ? `${taken} taken so far.` : "Leave it empty for no limit."}
        >
          <Input
            id={IDS.spots}
            inputMode="numeric"
            autoComplete="off"
            value={values.spots}
            aria-invalid={errors.spots ? true : undefined}
            aria-describedby={describedBy(IDS.spots, errors.spots, true)}
            onChange={(event) => set("spots", event.target.value)}
          />
        </FormField>
        <FormField id={IDS.minAge} label="Youngest age" error={errors.minAge}>
          <Input
            id={IDS.minAge}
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
          max={lastDay}
          value={values.closesOn}
          aria-invalid={errors.closesOn ? true : undefined}
          aria-describedby={describedBy(IDS.closesOn, errors.closesOn, true)}
          onChange={(event) => set("closesOn", event.target.value)}
        />
      </FormField>

      <div role="group" aria-labelledby="questions-label" className="space-y-5">
        <div className="space-y-1">
          <p id="questions-label" className="text-base font-medium">
            Also ask about
          </p>
          <p className="text-sm text-muted-foreground">
            The form always asks for a name, a phone number, and a parent for anyone under 18.
          </p>
        </div>
        {QUESTIONS.map(({ field, title, hint }) => (
          <SwitchRow
            key={field}
            id={`sign-up-${field}`}
            title={title}
            hint={hint}
            checked={values[field]}
            disabled={disabled}
            onChange={(checked) => set(field, checked)}
          />
        ))}
      </div>
    </>
  );
}

/** Something on or off, with a line about what it does. */
function SwitchRow({
  id,
  title,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  title: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Label htmlFor={id} className={SWITCH_ROW}>
      <span className="min-w-0 space-y-0.5">
        <span id={`${id}-title`} className="block text-base font-medium">
          {title}
        </span>
        <span id={`${id}-hint`} className="block text-sm text-muted-foreground">
          {hint}
        </span>
      </span>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-hint`}
        onCheckedChange={onChange}
      />
    </Label>
  );
}
