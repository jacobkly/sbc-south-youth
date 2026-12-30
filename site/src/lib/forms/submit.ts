import "server-only";
import { failures } from "@/content/forms";
import type { MessageSave, MessageSaved } from "@/lib/supabase/admin";
import { looksAutomated } from "./guard";
import { checkMessage, type FieldErrors, messageKinds, type MessageKind, readMessageInput } from "./schemas";
import { checkSender, type SenderDeps } from "./sender";

/**
 * What happens when someone sends a message form. Nothing here talks to
 * the network, so it's tested with fakes, and actions.ts wires in the real
 * Turnstile, database, and email drain.
 */

export type SubmitResult =
  | { status: "invalid"; errors: FieldErrors }
  | { status: "sent"; firstName: string }
  | { status: "failed"; message: string };

export type SaveInput = MessageSave;

/** Everything handleMessage() talks to, so tests can swap in fakes. */
export type SubmitDeps = SenderDeps & {
  save: (input: SaveInput) => Promise<MessageSaved>;
  /** Sends the alert the save just queued, once the person has their answer. */
  sendAlerts: () => void;
};

/**
 * Checks and saves a message. Anyone can send anything here, so it checks
 * everything again instead of trusting the page. A bot caught by the
 * honeypot or the timing gets the same "sent" a person does, so it can't
 * tell it was caught. A person Turnstile turns away, or who hits a setup
 * problem, is told it didn't send and how else to reach us.
 */
export async function handleMessage(kind: MessageKind, data: FormData, deps: SubmitDeps): Promise<SubmitResult> {
  if (!messageKinds.includes(kind)) return { status: "failed", message: "That form doesn't exist." };

  const result = checkMessage(kind, readMessageInput(data));
  if (!result.ok) return { status: "invalid", errors: result.errors };

  const { kind: form, reason, ...payload } = result.message;
  const firstName = payload.name.split(/\s+/)[0];
  if (looksAutomated(data)) return { status: "sent", firstName };

  const sender = await checkSender(data, deps);
  if (!sender.ok) return { status: "failed", message: sender.message };
  const { env, ipHash } = sender;

  let saved: MessageSaved;
  try {
    saved = await deps.save({
      // A takedown request comes through the Contact form, and is filed as one.
      kind: reason ?? form,
      payload,
      ipHash,
      env: env.appEnv,
      alertTo: env.alertTo,
    });
  } catch (error) {
    deps.report(`${kind[0].toUpperCase()}${kind.slice(1)} form`, error);
    return { status: "failed", message: failures.notSaved };
  }
  if (saved.status === "limited") return { status: "failed", message: saved.message };

  if (env.alertTo) deps.sendAlerts();
  return { status: "sent", firstName };
}
