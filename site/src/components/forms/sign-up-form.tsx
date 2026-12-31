"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { OutLink } from "@/components/site/out-link";
import { Part } from "@/components/site/page-parts";
import { signUps } from "@/content/sign-ups";
import { instagram } from "@/content/site";
import { limits } from "@/lib/forms/schemas";
import { choosePayment, signUp } from "@/lib/sign-ups/actions";
import { checkPayment } from "@/lib/sign-ups/payment";
import { checkRegistration, readRegistration } from "@/lib/sign-ups/registration";
import { ageChoices, type SignUps } from "@/lib/sign-ups/sign-ups";
import type { PaymentResult, SignUpResult } from "@/lib/sign-ups/submit";
import type { ToPay } from "@/lib/supabase/admin";
import { Checkbox, Choices, PrivacyNote, TextArea, TextField } from "./fields";
import { DoneHeading, FormShell } from "./form-shell";

type Event = Pick<SignUps, "minAge" | "price" | "asks"> & { eventId: string; full: boolean };
type SignedUp = Extract<SignUpResult, { status: "sent" }>;
type Paid = Extract<PaymentResult, { status: "sent" }>;

const pair = "grid w-full items-start gap-6 sm:grid-cols-2 sm:gap-4";

/** An event's sign-up, one part of the page for each group of questions, then how they're paying. */
export function SignUpForm(event: Event) {
  // Each person gets a fresh form.
  const [person, setPerson] = useState(1);
  return <OnePerson key={person} {...event} onAnother={() => setPerson(person + 1)} />;
}

function OnePerson({ eventId, minAge, price, asks, full, onAnother }: Event & { onAnother: () => void }) {
  const [minor, setMinor] = useState(false);

  function check(data: FormData) {
    const result = checkRegistration(readRegistration(data), asks);
    return result.ok ? {} : result.errors;
  }

  return (
    <FormShell
      action="sign-up"
      submitLabel={full ? signUps.button.full : signUps.button.open}
      finePrint={<PrivacyNote>{signUps.finePrint}</PrivacyNote>}
      check={check}
      send={(data) => signUp(eventId, asks, data)}
      done={(sent: SignedUp) => <AfterSignUp sent={sent} price={price} onAnother={onAnother} />}
      className="grid gap-14 md:gap-[6cqw]"
      footClassName="md:pl-[34cqw]"
    >
      {(errors) => (
        <>
          <Part title={signUps.you}>
            <div className={pair}>
              <TextField
                label="First name"
                name="first_name"
                autoComplete="given-name"
                maxLength={limits.name}
                error={errors.first_name}
              />
              <TextField
                label="Last name"
                name="last_name"
                autoComplete="family-name"
                maxLength={limits.name}
                error={errors.last_name}
              />
              <TextField
                label="Phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                maxLength={limits.phone}
                error={errors.phone}
              />
              <TextField
                label="Email"
                optional
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={limits.email}
                error={errors.email}
              />
            </div>
            <Choices
              legend="How old are you?"
              name="age"
              choices={ageChoices(minAge)}
              error={errors.age}
              onValueChange={(age) => setMinor(age === "minor")}
            />
          </Part>

          {minor && (
            <Part title={signUps.parent}>
              <div className={pair}>
                <TextField
                  label="Their name"
                  name="guardian_name"
                  autoComplete="off"
                  maxLength={limits.name}
                  error={errors.guardian_name}
                />
                <TextField
                  label="Their phone"
                  name="guardian_phone"
                  type="tel"
                  autoComplete="off"
                  maxLength={limits.phone}
                  error={errors.guardian_phone}
                />
              </div>
              <Checkbox name="guardian_agreed" value="yes" label={signUps.agreed} error={errors.guardian_agreed} />
            </Part>
          )}

          {asks.emergency && (
            <Part title={signUps.emergency}>
              <div className={pair}>
                <TextField
                  label="Emergency contact"
                  name="emergency_name"
                  autoComplete="off"
                  maxLength={limits.name}
                  error={errors.emergency_name}
                />
                <TextField
                  label="Their phone"
                  name="emergency_phone"
                  type="tel"
                  autoComplete="off"
                  maxLength={limits.phone}
                  error={errors.emergency_phone}
                />
              </div>
            </Part>
          )}

          {(asks.food || asks.other) && (
            <Part title={signUps.notes}>
              {asks.food && (
                <TextArea
                  label={signUps.food}
                  optional
                  name="food_note"
                  rows={2}
                  limit={limits.note}
                  error={errors.food_note}
                />
              )}
              {asks.other && (
                <TextArea
                  label={signUps.other}
                  optional
                  name="other_note"
                  rows={2}
                  limit={limits.note}
                  error={errors.other_note}
                />
              )}
            </Part>
          )}
        </>
      )}
    </FormShell>
  );
}

/** How to pay when there's something to pay, or else that they're done. */
function AfterSignUp({ sent, price, onAnother }: { sent: SignedUp; price?: string; onAnother: () => void }) {
  const { firstName, place, pay } = sent;
  const { done } = signUps;
  if (pay) return <Pay firstName={firstName} already={place === "already"} pay={pay} price={price} onAnother={onAnother} />;
  if (place === "waitlisted") {
    return <Done title={done.waitlisted(firstName)} note={done.wait} onAnother={onAnother} />;
  }
  if (place === "already") return <Done title={done.already(firstName)} note={done.nothingElse} onAnother={onAnother} />;
  return <Done title={done.registered(firstName)} note={done.free} onAnother={onAnother} />;
}

function checkPay(data: FormData) {
  const result = checkPayment(data);
  return result.ok ? {} : result.errors;
}

/** Shows how to pay, then asks how they did. That's what gives them a spot. */
function Pay({
  firstName,
  already,
  pay,
  price,
  onAnother,
}: {
  firstName: string;
  already: boolean;
  pay: ToPay;
  price?: string;
  onAnother: () => void;
}) {
  const [method, setMethod] = useState<string>();
  const { pay: copy, done } = signUps;

  function afterPaying({ place, cash }: Paid) {
    if (place === "registered") {
      return <Done title={done.registered(firstName)} note={cash ? done.cash : done.paid} refund onAnother={onAnother} />;
    }
    return <Done title={done.waitlisted(firstName)} note={cash ? done.wait : done.waitPaid} onAnother={onAnother} />;
  }

  return (
    <FormShell
      submitLabel={copy.button}
      finePrint={<p className="max-w-[38em] text-small text-muted">{copy.later}</p>}
      check={checkPay}
      send={(data) => choosePayment(pay.key, data)}
      done={afterPaying}
      className="grid gap-14 md:gap-[6cqw]"
      footClassName="md:pl-[34cqw]"
    >
      {(errors) => (
        <>
          <div className="grid max-w-[38em] gap-4 md:ml-[34cqw]">
            <DoneHeading>{already ? copy.already(firstName) : copy.unpaid(firstName)}</DoneHeading>
            <p>{already ? copy.alreadyWhy : copy.unpaidWhy}</p>
          </div>

          <Part title={copy.how}>
            {price && <p className="font-display text-h3">{price}</p>}
            <p className="whitespace-pre-line">{pay.howToPay ?? copy.ask}</p>
          </Part>

          <Part title={copy.done}>
            <Choices
              legend={copy.legend}
              name="method"
              choices={copy.methods}
              error={errors.method}
              onValueChange={setMethod}
            />
            {method && method !== "cash" && (
              <TextField
                label={copy.payer}
                hint={copy.payerHint}
                name="payer_name"
                autoComplete="off"
                maxLength={limits.name}
                error={errors.payer_name}
              />
            )}
          </Part>

          <Part title={copy.refundTitle}>
            <p>{copy.refund}</p>
          </Part>
        </>
      )}
    </FormShell>
  );
}

function Done({
  title,
  note,
  refund = false,
  onAnother,
}: {
  title: string;
  note: string;
  /** Says how refunds work once more, for the screenshot. */
  refund?: boolean;
  onAnother: () => void;
}) {
  const { done, pay } = signUps;
  return (
    <div className="grid max-w-[38em] justify-items-start gap-6 md:ml-[34cqw]">
      <DoneHeading>{title}</DoneHeading>
      <p>{note}</p>
      {refund && <p>{pay.refund}</p>}
      <p>
        {done.screenshot} {done.questions}{" "}
        <OutLink href={instagram} className="underline underline-offset-4">
          on Instagram
        </OutLink>
        .
      </p>
      <Button variant="secondary" onClick={onAnother}>
        {done.another}
      </Button>
    </div>
  );
}
