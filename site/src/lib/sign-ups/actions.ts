"use server";

import { readFormEnv } from "@/lib/env";
import { reportError } from "@/lib/errors/report";
import { senderAddress } from "@/lib/forms/sender";
import { verifyTurnstile } from "@/lib/forms/turnstile";
import { saveRegistration } from "@/lib/supabase/admin";
import { handleSignUp, type SignUpResult } from "./submit";

/** Puts someone on an event's waitlist. */
export async function signUp(eventId: string, data: FormData): Promise<SignUpResult> {
  return handleSignUp(eventId, data, {
    env: () => readFormEnv(),
    ip: await senderAddress(),
    verify: (token, ip, secret) => verifyTurnstile(token, { secret, ip }),
    save: saveRegistration,
    report: reportError,
  });
}
