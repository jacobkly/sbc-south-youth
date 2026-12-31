"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircleIcon, TriangleAlertIcon } from "lucide-react";
import { CHECK_ROW, OPTION_TILE } from "@/components/portal/choices";
import { describedBy, FormField } from "@/components/portal/form-field";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
import { Checkbox } from "@/components/portal/ui/checkbox";
import { Input } from "@/components/portal/ui/input";
import { Label } from "@/components/portal/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/portal/ui/radio-group";
import { Textarea } from "@/components/portal/ui/textarea";
import { addPerson, updatePerson, type PersonResult } from "@/lib/portal/sign-ups/actions";
import { personHref } from "@/lib/portal/sign-ups/list";
import {
  checkPerson,
  PERSON_FIELDS,
  type PersonErrors,
  type PersonValues,
} from "@/lib/portal/sign-ups/person";
import type { SignUpSettings } from "@/lib/portal/sign-ups/settings";

const OFFLINE = "Couldn't reach the portal. Check your connection and try again.";

type TextKey = Exclude<keyof PersonValues, "age" | "guardianAgreed">;

const idOf = (field: keyof PersonValues) => `person-${field}`;

/** Where the focus goes for a field's problem. The age is a pair of tiles, so it goes to the first. */
const focusId = (field: keyof PersonValues) => (field === "age" ? "person-age-minor" : idOf(field));

/**
 * Someone's answers, typed in by an owner: a new person who asked in person
 * or by text, or a fix to one who's already on the list.
 */
export function PersonForm({
  eventId,
  personId,
  initial,
  asks,
  readOnly,
}: {
  eventId: string;
  /** The sign-up to change, or null to add someone. */
  personId: string | null;
  initial: PersonValues;
  asks: Pick<SignUpSettings, "ask_emergency" | "ask_food" | "ask_other">;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<PersonErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const disabled = readOnly || busy;

  // An answer someone already gave stays in reach after its question is turned off.
  const emergency = asks.ask_emergency || initial.emergencyName !== "";
  const food = asks.ask_food || initial.foodNote !== "";
  const other = asks.ask_other || initial.otherNote !== "";

  function set<K extends keyof PersonValues>(field: K, value: PersonValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFailure(null);
  }

  function showErrors(found: PersonErrors) {
    setErrors(found);
    const first = PERSON_FIELDS.find((field) => found[field]);
    if (first) document.getElementById(focusId(first))?.focus();
  }

  async function save() {
    setFailure(null);
    const check = checkPerson(values);
    if (!check.ok) return showErrors(check.errors);
    setBusy(true);
    let result: PersonResult;
    try {
      result = await (personId ? updatePerson(personId, values) : addPerson(eventId, values));
    } catch {
      result = { status: "failed", message: OFFLINE };
    }
    // Once it's saved, the button stays busy until their page opens.
    if (result.status === "done") return router.replace(personHref(result.id));
    setBusy(false);
    if (result.status === "invalid") showErrors(result.errors);
    else setFailure(result.message);
  }

  const inputProps = (field: TextKey) => ({
    id: idOf(field),
    autoComplete: "off",
    value: values[field],
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": describedBy(idOf(field), errors[field]),
    onChange: (event: { target: { value: string } }) => set(field, event.target.value),
  });
  const phoneProps = (field: TextKey) => ({ ...inputProps(field), type: "tel", inputMode: "tel" as const });

  return (
    <form
      className="space-y-10"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <fieldset disabled={disabled} className="min-w-0 space-y-12">
        <div className="space-y-7">
          <Pair>
            <FormField id={idOf("firstName")} label="First name" error={errors.firstName}>
              <Input {...inputProps("firstName")} />
            </FormField>
            <FormField id={idOf("lastName")} label="Last name" error={errors.lastName}>
              <Input {...inputProps("lastName")} />
            </FormField>
          </Pair>
          <Pair>
            <FormField id={idOf("phone")} label="Phone" error={errors.phone}>
              <Input {...phoneProps("phone")} />
            </FormField>
            <FormField id={idOf("email")} label="Email" optional error={errors.email}>
              <Input {...inputProps("email")} type="email" inputMode="email" />
            </FormField>
          </Pair>
          <FormField id={idOf("age")} label="Age" error={errors.age} group>
            <RadioGroup
              value={values.age}
              onValueChange={(value) => set("age", value === "minor" ? "minor" : "adult")}
              disabled={disabled}
              aria-labelledby={`${idOf("age")}-label`}
              aria-describedby={describedBy(idOf("age"), errors.age)}
              className="grid-cols-2 gap-2.5"
            >
              <Label htmlFor="person-age-minor" className={OPTION_TILE}>
                <RadioGroupItem
                  id="person-age-minor"
                  value="minor"
                  aria-invalid={errors.age ? true : undefined}
                />
                Under 18
              </Label>
              <Label htmlFor="person-age-adult" className={OPTION_TILE}>
                <RadioGroupItem
                  id="person-age-adult"
                  value="adult"
                  aria-invalid={errors.age ? true : undefined}
                />
                18 or older
              </Label>
            </RadioGroup>
          </FormField>
        </div>

        {values.age === "minor" && (
          <Group id="person-guardian" heading="Parent or guardian">
            <Pair>
              <FormField id={idOf("guardianName")} label="Their name" error={errors.guardianName}>
                <Input {...inputProps("guardianName")} />
              </FormField>
              <FormField id={idOf("guardianPhone")} label="Their phone" error={errors.guardianPhone}>
                <Input {...phoneProps("guardianPhone")} />
              </FormField>
            </Pair>
            <div className="space-y-2">
              <Label htmlFor={idOf("guardianAgreed")} className={CHECK_ROW}>
                <Checkbox
                  id={idOf("guardianAgreed")}
                  className="mt-0.5"
                  checked={values.guardianAgreed}
                  disabled={disabled}
                  aria-invalid={errors.guardianAgreed ? true : undefined}
                  aria-describedby={describedBy(idOf("guardianAgreed"), errors.guardianAgreed)}
                  onCheckedChange={(checked) => set("guardianAgreed", checked === true)}
                />
                <span className="min-w-0 font-medium">They said yes to them going</span>
              </Label>
              {errors.guardianAgreed && (
                <p id={`${idOf("guardianAgreed")}-error`} className="text-sm text-destructive">
                  {errors.guardianAgreed}
                </p>
              )}
            </div>
          </Group>
        )}

        {emergency && (
          <Group id="person-emergency" heading="Emergency contact">
            <Pair>
              <FormField id={idOf("emergencyName")} label="Name" optional error={errors.emergencyName}>
                <Input {...inputProps("emergencyName")} />
              </FormField>
              <FormField id={idOf("emergencyPhone")} label="Phone" optional error={errors.emergencyPhone}>
                <Input {...phoneProps("emergencyPhone")} />
              </FormField>
            </Pair>
          </Group>
        )}

        {(food || other) && (
          <Group id="person-notes" heading="Notes">
            <Pair>
              {food && (
                <FormField id={idOf("foodNote")} label="Food" optional error={errors.foodNote}>
                  <Textarea {...inputProps("foodNote")} rows={3} />
                </FormField>
              )}
              {other && (
                <FormField id={idOf("otherNote")} label="Anything else" optional error={errors.otherNote}>
                  <Textarea {...inputProps("otherNote")} rows={3} />
                </FormField>
              )}
            </Pair>
          </Group>
        )}
      </fieldset>

      {failure && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertDescription>{failure}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" size="lg" className="w-full @4xl/main:w-auto @4xl/main:min-w-60" disabled={disabled}>
        {busy && <LoaderCircleIcon className="animate-spin" aria-hidden />}
        {busy ? "Saving…" : personId ? "Save" : "Add them"}
      </Button>
    </form>
  );
}

/** Two short fields side by side where there's room. */
function Pair({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-7 @xl/main:grid-cols-2 @xl/main:gap-4">{children}</div>;
}

function Group({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-5">
      <h2 id={`${id}-heading`} className="section-title">
        {heading}
      </h2>
      {children}
    </section>
  );
}
