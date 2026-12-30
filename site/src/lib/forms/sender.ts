import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { failures } from "@/content/forms";
import type { FormEnv } from "@/lib/env";
import { TURNSTILE_FIELD } from "./guard";

/**
 * Who's sending a form: a person, and from where. Every public form asks
 * this before it saves anything.
 */

const NOT_SET_UP = "Set TURNSTILE_SECRET_KEY and FORM_IP_SALT before the forms can save messages.";

export type SenderDeps = {
  /** Read on each send, so a missing setting stops only the forms. */
  env: () => FormEnv;
  /** The sender's address, as the host saw it. */
  ip: string | null;
  verify: (token: string | null, ip: string | null, secret: string) => Promise<boolean>;
  /** Puts an error on the owners' error log, so a form that didn't save never goes unnoticed. */
  report: (source: string, error: unknown) => void;
};

export type Sender = { ok: true; env: FormEnv; ipHash: string } | { ok: false; message: string };

/**
 * Keys the sender's address into a hash, so the hourly limit can count
 * what they send without the address ever being stored. An unknown
 * address shares one count, which only ever limits sooner.
 */
function hashAddress(ip: string | null, salt: string): string {
  return createHmac("sha256", salt)
    .update(ip ?? "unknown")
    .digest("hex");
}

/** Checks the settings and the sender's Turnstile token. */
export async function checkSender(data: FormData, deps: SenderDeps): Promise<Sender> {
  let env: FormEnv;
  try {
    env = deps.env();
  } catch (error) {
    deps.report("Message forms", error);
    return { ok: false, message: failures.notSetUp };
  }
  const { turnstileSecret, ipSalt } = env;
  if (!turnstileSecret || !ipSalt) {
    deps.report("Message forms", new Error(NOT_SET_UP));
    return { ok: false, message: failures.notSetUp };
  }

  const token = data.get(TURNSTILE_FIELD);
  if (!(await deps.verify(typeof token === "string" ? token : null, deps.ip, turnstileSecret))) {
    return { ok: false, message: failures.notChecked };
  }
  return { ok: true, env, ipHash: hashAddress(deps.ip, ipSalt) };
}

/**
 * The sender's address, from the headers the host adds. Cloudflare always
 * sets cf-connecting-ip itself, so it comes first: a sender can make up
 * the other two, which are for a host without Cloudflare in front.
 */
export function addressFrom(sent: Pick<Headers, "get">): string | null {
  const forwarded = sent.get("x-forwarded-for")?.split(",")[0]?.trim();
  return sent.get("cf-connecting-ip")?.trim() || sent.get("x-real-ip")?.trim() || forwarded || null;
}

/** The address of whoever sent this request. */
export async function senderAddress(): Promise<string | null> {
  return addressFrom(await headers());
}
