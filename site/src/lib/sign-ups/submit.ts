import "server-only";
import { failures } from "@/content/forms";
import { signUpFailures } from "@/content/sign-ups";
import { looksAutomated } from "@/lib/forms/guard";
import { checkSender, readSender, type SenderDeps } from "@/lib/forms/sender";
import type {
  PaymentSave,
  PaymentSaved,
  RegistrationSave,
  RegistrationSaved,
  ToPay,
} from "@/lib/supabase/admin";
import { checkPayment, type PaymentErrors } from "./payment";
import { checkRegistration, readRegistration, type RegistrationErrors } from "./registration";
import type { Asks } from "./sign-ups";

/**
 * What happens when someone signs up for an event, and when they say how
 * they're paying. Nothing here talks to the network, so it's tested with
 * fakes, and actions.ts wires in the real Turnstile and database.
 */

export type SignUpResult =
  | { status: "invalid"; errors: RegistrationErrors }
  | {
      status: "sent";
      firstName: string;
      /** `unpaid` has no spot yet. `already` signed up before this. */
      place: "registered" | "waitlisted" | "unpaid" | "already";
      /** Set when they can say how they're paying. */
      pay: ToPay | null;
    }
  | { status: "failed"; message: string };

export type SignUpDeps = SenderDeps & { save: (input: RegistrationSave) => Promise<RegistrationSaved> };

/**
 * Checks and saves a sign-up. Anyone can send anything here, so it checks
 * the answers again, and the database checks them against the event's own
 * settings, whatever `asks` says. A bot gets a "sent" like a person does,
 * without how to pay.
 */
export async function handleSignUp(
  eventId: string,
  asks: Asks,
  data: FormData,
  deps: SignUpDeps,
): Promise<SignUpResult> {
  const result = checkRegistration(readRegistration(data), asks);
  if (!result.ok) return { status: "invalid", errors: result.errors };

  const { registration } = result;
  const firstName = registration.first_name;
  if (looksAutomated(data)) return { status: "sent", firstName, place: "waitlisted", pay: null };

  const sender = await checkSender(data, deps);
  if (!sender.ok) return { status: "failed", message: sender.message };
  // Staging shares production's database, where this would take a real spot.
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
    case "closed":
      return { status: "failed", message: signUpFailures.closed };
    default:
      return { status: "sent", firstName, place: saved.status, pay: "pay" in saved ? saved.pay : null };
  }
}

export type PaymentResult =
  | { status: "invalid"; errors: PaymentErrors }
  | { status: "sent"; place: "registered" | "waitlisted"; cash: boolean }
  | { status: "failed"; message: string };

export type PaymentDeps = Omit<SenderDeps, "verify"> & { save: (input: PaymentSave) => Promise<PaymentSaved> };

/**
 * Saves how someone says they're paying. The key from signing up stands in
 * for Turnstile, since only a sign-up that passed it gets one.
 */
export async function handlePayment(key: string, data: FormData, deps: PaymentDeps): Promise<PaymentResult> {
  const result = checkPayment(data);
  if (!result.ok) return { status: "invalid", errors: result.errors };

  const sender = readSender(deps);
  if (!sender.ok) return { status: "failed", message: sender.message };
  if (sender.env.appEnv === "staging") return { status: "failed", message: signUpFailures.staging };

  let saved: PaymentSaved;
  try {
    saved = await deps.save({ key, ...result.payment, ipHash: sender.ipHash });
  } catch (error) {
    deps.report("Event payment", error);
    return { status: "failed", message: failures.notSaved };
  }

  if (saved.status === "limited") return { status: "failed", message: saved.message };
  if (saved.status === "closed") return { status: "failed", message: signUpFailures.payClosed };
  return { status: "sent", place: saved.status, cash: result.payment.method === "cash" };
}
