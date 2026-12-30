"use client";

import { useState } from "react";
import { CircleCheckIcon, LoaderCircleIcon, TriangleAlertIcon } from "lucide-react";
import { OPTION_TILE, SWITCH_ROW } from "@/components/portal/choices";
import { describedBy, FormField } from "@/components/portal/form-field";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { Input } from "@/components/portal/ui/input";
import { Label } from "@/components/portal/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/portal/ui/radio-group";
import { Switch } from "@/components/portal/ui/switch";
import { Textarea } from "@/components/portal/ui/textarea";
import type { IsoDate } from "@/lib/dates";
import { saveSettings, type SettingsResult } from "@/lib/portal/sign-ups/actions";
import { checkSettings, type SettingsErrors, type SettingsValues } from "@/lib/portal/sign-ups/settings";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";
const IDS = {
  price: "sign-up-price",
  howToPay: "sign-up-pay",
  spots: "sign-up-spots",
  minAge: "sign-up-age",
  closesOn: "sign-up-closes",
};
const ORDER = ["price", "howToPay", "spots", "minAge", "closesOn"] as const;

/** What the sign-up form can also ask. Names, phones, and a parent's yes are always asked. */
const QUESTIONS = [
  { field: "askEmergency", title: "Emergency contact", hint: "Who to call if something happens." },
  { field: "askFood", title: "Food", hint: "Allergies or anything they can't eat." },
  { field: "askOther", title: "Anything else", hint: "A blank box for whatever leaders should know." },
] as const;

/** An event's sign-ups: whether they're open, what it costs, who can come, and what the form asks. */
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
    // Turning sign-ups off, or making it free, also settles a missing price or way to pay.
    const settled: SettingsErrors =
      field === "costs"
        ? { price: undefined, howToPay: undefined }
        : { [field === "isOpen" ? "howToPay" : field]: undefined };
    setErrors((current) => ({ ...current, ...settled }));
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
      className="space-y-7"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <fieldset disabled={readOnly || busy} className="min-w-0 space-y-7">
        <SwitchRow
          id="sign-up-open"
          title="Take sign-ups"
          hint="Puts a sign-up button on the event's page."
          checked={values.isOpen}
          disabled={readOnly || busy}
          onChange={(checked) => set("isOpen", checked)}
        />

        <FormField id="sign-up-costs" label="Cost" group>
          <RadioGroup
            value={values.costs ? "costs" : "free"}
            onValueChange={(value) => set("costs", value === "costs")}
            disabled={readOnly || busy}
            aria-labelledby="sign-up-costs-label"
            className="grid-cols-2 gap-2.5"
          >
            <Label htmlFor="sign-up-costs-free" className={OPTION_TILE}>
              <RadioGroupItem id="sign-up-costs-free" value="free" />
              Free
            </Label>
            <Label htmlFor="sign-up-costs-money" className={OPTION_TILE}>
              <RadioGroupItem id="sign-up-costs-money" value="costs" />
              Costs money
            </Label>
          </RadioGroup>
        </FormField>

        {values.costs && (
          <>
            <FormField id={IDS.price} label="Price for each person" error={errors.price}>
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
                  aria-describedby={describedBy(IDS.price, errors.price)}
                  onChange={(event) => set("price", event.target.value)}
                />
              </div>
            </FormField>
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
          </>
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

        <section aria-labelledby="questions-heading" className="space-y-5 pt-3">
          <div className="space-y-1">
            <h2 id="questions-heading" className="section-title">
              Also ask about
            </h2>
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
              disabled={readOnly || busy}
              onChange={(checked) => set(field, checked)}
            />
          ))}
        </section>
      </fieldset>

      {failure && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-3">
        <Button type="submit" size="lg" className="w-full" disabled={readOnly || busy}>
          {busy && <LoaderCircleIcon className="animate-spin" aria-hidden />}
          {busy ? "Saving…" : "Save"}
        </Button>
        <p role="status" className="flex items-center gap-2 text-sm empty:hidden">
          {saved && (
            <>
              <CircleCheckIcon className="size-4 shrink-0 text-good" aria-hidden />
              {saved}
            </>
          )}
        </p>
      </div>
    </form>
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
