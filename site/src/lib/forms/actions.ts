"use server";

import { after } from "next/server";
import { drainEmails } from "@/lib/email/drain";
import { readFormEnv } from "@/lib/env";
import { reportError } from "@/lib/errors/report";
import { saveMessage } from "@/lib/supabase/admin";
import type { MessageKind } from "./schemas";
import { senderAddress } from "./sender";
import { handleMessage, type SubmitResult } from "./submit";
import { verifyTurnstile } from "./turnstile";

/**
 * Sends a message from one of the forms. The database pokes the email
 * drain when it queues the alert, but that poke only reaches production,
 * so the alert also goes from here once the person has their answer. Each
 * email is claimed once, so the two never send it twice.
 */
export async function submitMessage(kind: MessageKind, data: FormData): Promise<SubmitResult> {
  return handleMessage(kind, data, {
    env: () => readFormEnv(),
    ip: await senderAddress(),
    verify: (token, ip, secret) => verifyTurnstile(token, { secret, ip }),
    save: saveMessage,
    sendAlerts: () =>
      after(async () => {
        try {
          await drainEmails();
        } catch (error) {
          reportError("Form alert", error);
        }
      }),
    report: reportError,
  });
}
