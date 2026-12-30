"use client";

import { useState } from "react";
import { Button } from "@/components/button";
import { OutLink } from "@/components/site/out-link";
import { Part } from "@/components/site/page-parts";
import { signUps } from "@/content/sign-ups";
import { instagram } from "@/content/site";
import { limits } from "@/lib/forms/schemas";
import { signUp } from "@/lib/sign-ups/actions";
import { checkRegistration, readRegistration } from "@/lib/sign-ups/registration";
import { ageChoices } from "@/lib/sign-ups/sign-ups";
import type { SignUpResult } from "@/lib/sign-ups/submit";
import { Checkbox, Choices, PrivacyNote, TextArea, TextField } from "./fields";
import { DoneHeading, FormShell } from "./form-shell";

function check(data: FormData) {
  const result = checkRegistration(readRegistration(data));
  return result.ok ? {} : result.errors;
}

const pair = "grid w-full items-start gap-6 sm:grid-cols-2 sm:gap-4";

/** An event's sign-up, one part of the page for each group of questions. */
export function SignUpForm({ eventId, minAge }: { eventId: string; minAge: number }) {
  // Each person gets a fresh form.
  const [person, setPerson] = useState(1);
  return <OnePerson key={person} eventId={eventId} minAge={minAge} onAnother={() => setPerson(person + 1)} />;
}

function OnePerson({ eventId, minAge, onAnother }: { eventId: string; minAge: number; onAnother: () => void }) {
  const [minor, setMinor] = useState(false);

  return (
    <FormShell
      action="sign-up"
      submitLabel={signUps.button}
      finePrint={<PrivacyNote>{signUps.finePrint}</PrivacyNote>}
      check={check}
      send={(data) => signUp(eventId, data)}
      done={(sent: Extract<SignUpResult, { status: "sent" }>) => <Done sent={sent} onAnother={onAnother} />}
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
            <TextArea label={signUps.food} optional name="food_note" rows={2} limit={limits.note} error={errors.food_note} />
            <TextArea
              label={signUps.other}
              optional
              name="other_note"
              rows={2}
              limit={limits.note}
              error={errors.other_note}
            />
          </Part>
        </>
      )}
    </FormShell>
  );
}

function Done({ sent, onAnother }: { sent: Extract<SignUpResult, { status: "sent" }>; onAnother: () => void }) {
  const { done } = signUps;
  return (
    <div className="grid max-w-[38em] justify-items-start gap-6 md:ml-[34cqw]">
      <DoneHeading>{(sent.already ? done.already : done.waitlisted)(sent.firstName)}</DoneHeading>
      <p>{sent.already ? done.nextAlready : done.next}</p>
      <ol className="grid list-decimal gap-3 pl-[1.3em]">
        <li className="whitespace-pre-line">{sent.howToPay ?? done.ask}</li>
        <li>{done.note}</li>
        <li>{done.confirm}</li>
      </ol>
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
