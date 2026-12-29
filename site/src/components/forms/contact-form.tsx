"use client";

import { useSyncExternalStore } from "react";
import { contactTopics, roleChoices, sent, takedown } from "@/content/forms";
import { submitMessage } from "@/lib/forms/actions";
import { checkMessage, limits, readMessageInput } from "@/lib/forms/schemas";
import { Checkbox, Choices, PrivacyNote, TextArea, TextField } from "./fields";
import { DoneHeading, FormShell } from "./form-shell";

const noSubscribe = () => () => {};

/**
 * The `?topic=` a link sent someone with, read in the browser so the page
 * itself can stay static. It's null in the server's HTML.
 */
function useTopic() {
  const id = useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("topic"),
    () => null,
  );
  return id && Object.hasOwn(contactTopics, id) ? contactTopics[id] : null;
}

function check(data: FormData) {
  const result = checkMessage("contact", readMessageInput(data));
  return result.ok ? {} : result.errors;
}

export function ContactForm() {
  const topic = useTopic();

  return (
    <FormShell
      action="contact"
      submitLabel="Send message"
      finePrint={<PrivacyNote>We only use this to write back.</PrivacyNote>}
      check={check}
      send={(data) => submitMessage("contact", data)}
      done={({ firstName }: { status: "sent"; firstName: string }) => (
        <div className="grid gap-3">
          <DoneHeading>{sent.contact.title(firstName)}</DoneHeading>
          <p>{sent.contact.body}</p>
        </div>
      )}
      className="grid gap-6"
    >
      {(errors) => (
        <>
          <TextField label="Your name" name="name" autoComplete="name" maxLength={limits.name} error={errors.name} />
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
            <TextField
              label="Email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={limits.email}
              error={errors.email}
            />
            <TextField
              label="Phone"
              optional
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={limits.phone}
              error={errors.phone}
            />
          </div>
          <Choices legend="I’m a…" name="role" choices={roleChoices} error={errors.role} />
          {/* Remounts once the topic is known, so a link can start the message. */}
          <TextArea
            key={topic?.label ?? "blank"}
            label="Your message"
            name="message"
            rows={5}
            limit={limits.message}
            defaultValue={topic?.message}
            error={errors.message}
          />
          {/* A photo link checks it, and it remounts once the topic is known. */}
          <Checkbox
            key={`reason-${topic?.label ?? "blank"}`}
            name="reason"
            value="takedown"
            label={takedown.label}
            defaultChecked={topic?.takedown}
          />
        </>
      )}
    </FormShell>
  );
}
