"use server";

import { readFormEnv } from "@/lib/env";
import { reportError } from "@/lib/errors/report";
import { senderAddress } from "@/lib/forms/sender";
import { verifyTurnstile } from "@/lib/forms/turnstile";
import { savePayment, saveRegistration } from "@/lib/supabase/admin";
import type { Asks } from "./sign-ups";
import { handlePayment, handleSignUp, type PaymentResult, type SignUpResult } from "./submit";

/** Signs someone up for an event. */
export async function signUp(eventId: string, asks: Asks, data: FormData): Promise<SignUpResult> {
  return handleSignUp(eventId, asks, data, {
    env: () => readFormEnv(),
    ip: await senderAddress(),
    verify: (token, ip, secret) => verifyTurnstile(token, { secret, ip }),
    save: saveRegistration,
    report: reportError,
  });
}

/** Saves how someone who just signed up is paying. */
export async function choosePayment(key: string, data: FormData): Promise<PaymentResult> {
  return handlePayment(key, data, {
    env: () => readFormEnv(),
    ip: await senderAddress(),
    save: savePayment,
    report: reportError,
  });
}
