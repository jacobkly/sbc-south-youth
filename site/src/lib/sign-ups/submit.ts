import "server-only";
import { failures } from "@/content/forms";
import { signUpFailures } from "@/content/sign-ups";
import { looksAutomated } from "@/lib/forms/guard";
import { checkSender, type SenderDeps } from "@/lib/forms/sender";
import type { RegistrationSave, RegistrationSaved } from "@/lib/supabase/admin";
import { checkRegistration, readRegistration, type RegistrationErrors } from "./registration";

/**
 * What happens when someone signs up for an event. Nothing here talks to
 * the network, so it's tested with fakes, and actions.ts wires in the
 * real Turnstile and database.
 */

export type SignUpResult =
  | { status: "invalid"; errors: RegistrationErrors }
  | {
      status: "sent";
      firstName: string;
      /** They were on the list before this. */
      already: boolean;
      howToPay: string | null;
    }
  | { status: "failed"; message: string };

export type SignUpDeps = SenderDeps & { save: (input: RegistrationSave) => Promise<RegistrationSaved> };

/**
 * Checks and saves a sign-up. Anyone can send anything here, so it checks
 * everything again instead of trusting the page. A bot gets the same
 * "sent" a person does, without how to pay.
 */
export async function handleSignUp(eventId: string, data: FormData, deps: SignUpDeps): Promise<SignUpResult> {
  const result = checkRegistration(readRegistration(data));
  if (!result.ok) return { status: "invalid", errors: result.errors };

  const { registration } = result;
  const firstName = registration.first_name;
  if (looksAutomated(data)) return { status: "sent", firstName, already: false, howToPay: null };

  const sender = await checkSender(data, deps);
  if (!sender.ok) return { status: "failed", message: sender.message };
  // Staging shares production's database, where this would take a real place in line.
  if (sender.env.appEnv === "staging") return { status: "failed", message: signUpFailures.staging };

  let saved: RegistrationSaved;
  try {
    saved = await deps.save({ eventId, registration, ipHash: sender.ipHash });
  } catch (error) {
    deps.report("Event sign-up", error);
    return { status: "failed", message: failures.notSaved };
  }

  switch (saved.status) {
    case "limited":
      return { status: "failed", message: saved.message };
    case "full":
    case "closed":
      return { status: "failed", message: signUpFailures[saved.status] };
    default:
      return { status: "sent", firstName, already: saved.status === "already", howToPay: saved.howToPay };
  }
}
