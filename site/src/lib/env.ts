import { z } from "zod";
import { cashtagPattern } from "./cash-app";
import { cookieOptionsFrom } from "./supabase/env";

/**
 * Server environment variables. They're read at build time for static
 * pages, so a change needs a redeploy. Every one is optional until the
 * site goes live: pages show a placeholder when a value is missing.
 */
const serverSchema = z.object({
  /** The Cash App cashtag on the Give page, e.g. "$ExampleYouth". */
  GIVE_CASHTAG: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .pipe(
      z
        .string()
        .regex(cashtagPattern, "must be a $ followed by up to 20 letters, numbers, or underscores")
        .optional(),
    )
    .optional(),
  /**
   * A church-owned number that takes texts, for "let us know you're
   * coming". Never a leader's personal cell. Any US format works.
   */
  CHURCH_TEXT_NUMBER: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .pipe(
      z
        .string()
        .transform((value) => value.replace(/[\s().-]/g, "").replace(/^\+?1?(\d{10})$/, "+1$1"))
        .pipe(z.string().regex(/^\+1\d{10}$/, "must be a US phone number"))
        .optional(),
    )
    .optional(),
});

export type ServerEnv = { giveCashtag: string | null; textNumber: string | null };

/** Validates the server variables, naming any bad one in the error. */
export function readServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  const result = serverSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid environment variables: ${problems.join("; ")}`);
  }
  return { giveCashtag: result.data.GIVE_CASHTAG ?? null, textNumber: result.data.CHURCH_TEXT_NUMBER ?? null };
}

export type AppEnv = "production" | "staging";

export type PortalEnv = {
  /** Staging is the dev branch's preview. It shares production's data, so it never writes. */
  appEnv: AppEnv;
  /** Where the portal links for reimbursements. */
  financesUrl: string;
  /** The portal's own address, for links in emails. */
  portalUrl: string;
  /**
   * Whether finances shares the portal's sign-in. It does once the sign-in
   * cookie has a domain, and then the portal is where everyone signs in.
   */
  sharedSignIn: boolean;
};

const blankAsMissing = z
  .string()
  .trim()
  .transform((value) => value || undefined);

const webAddress = z.url({ protocol: /^https?$/, error: "must be an http or https address" });

const portalSchema = z.object({
  APP_ENV: blankAsMissing.pipe(z.enum(["production", "staging"]).optional()).optional(),
  FINANCES_URL: blankAsMissing.pipe(webAddress.optional()).optional(),
  PORTAL_URL: blankAsMissing.pipe(webAddress.optional()).optional(),
});

/**
 * The portal's server variables, naming any bad one in the error. Without
 * APP_ENV this is production, so a staging copy must set it to staging
 * before it can touch production's data.
 */
export function readPortalEnv(source: Record<string, string | undefined> = process.env): PortalEnv {
  const result = portalSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid environment variables: ${problems.join("; ")}`);
  }
  const { APP_ENV, FINANCES_URL, PORTAL_URL } = result.data;
  return {
    appEnv: APP_ENV ?? "production",
    financesUrl: (FINANCES_URL ?? "https://finances.sbcsouthyouth.com").replace(/\/+$/, ""),
    portalUrl: (PORTAL_URL ?? "https://portal.sbcsouthyouth.com").replace(/\/+$/, ""),
    sharedSignIn: Boolean(cookieOptionsFrom({ domain: source.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN }).domain),
  };
}

export type EmailEnv = {
  appEnv: AppEnv;
  /**
   * Unset until the sender and either the API key or a local inbox are set.
   * Then email is off: nothing is logged or sent. A local inbox wins over
   * Resend, so a dev machine with a real key still never emails anyone.
   */
  sending: { apiKey: string; from: string } | { localInbox: string; from: string } | null;
  /** Where staging sends every email, so a test never reaches anyone else. */
  ownerAlertEmail: string | null;
  /** Checks that a webhook request really came from Resend. */
  webhookSecret: string | null;
  /** Shared with the database, which sends it when it pokes the drain. */
  drainSecret: string | null;
};

const emailAddress = z.email({ error: "must be an email address" });

// `Name <address>` or a bare address, on one line, so it can't add headers.
const sender = z.string().refine((value) => {
  if (/[\r\n]/.test(value)) return false;
  const named = /^[^<>"]+ <([^<>\s]+)>$/.exec(value);
  return emailAddress.safeParse(named ? named[1] : value).success;
}, "must be an address, like Youth <hello@mail.example.com>");

// Only this computer: a local inbox is a dev tool, and an address anywhere
// else would send real email around Resend's suppression and logs.
const loopback = /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\/*$/;

const emailSchema = z.object({
  RESEND_API_KEY: blankAsMissing
    .pipe(z.string().startsWith("re_", "must be a Resend API key (re_...)").optional())
    .optional(),
  EMAIL_FROM: blankAsMissing.pipe(sender.optional()).optional(),
  OWNER_ALERT_EMAIL: blankAsMissing.pipe(emailAddress.toLowerCase().optional()).optional(),
  RESEND_WEBHOOK_SECRET: blankAsMissing
    .pipe(z.string().startsWith("whsec_", "must be a Resend signing secret (whsec_...)").optional())
    .optional(),
  EMAIL_DRAIN_SECRET: blankAsMissing.pipe(z.string().min(16, "must be at least 16 characters").optional()).optional(),
  /** Mailpit from the local Supabase stack, like http://127.0.0.1:54324. Local development only. */
  EMAIL_LOCAL_INBOX: blankAsMissing
    .pipe(
      z.string().regex(loopback, "must be an http address on this computer, like http://127.0.0.1:54324").optional(),
    )
    .optional(),
});

/**
 * The email settings, naming any bad one in the error. They're server-only:
 * nothing here may ever be a NEXT_PUBLIC_ variable.
 */
export function readEmailEnv(source: Record<string, string | undefined> = process.env): EmailEnv {
  const result = emailSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`);
    throw new Error(`Invalid environment variables: ${problems.join("; ")}`);
  }
  const {
    RESEND_API_KEY,
    EMAIL_FROM,
    OWNER_ALERT_EMAIL,
    RESEND_WEBHOOK_SECRET,
    EMAIL_DRAIN_SECRET,
    EMAIL_LOCAL_INBOX,
  } = result.data;
  let sending: EmailEnv["sending"] = null;
  if (EMAIL_FROM && EMAIL_LOCAL_INBOX) {
    sending = { localInbox: EMAIL_LOCAL_INBOX.replace(/\/+$/, ""), from: EMAIL_FROM };
  } else if (EMAIL_FROM && RESEND_API_KEY) {
    sending = { apiKey: RESEND_API_KEY, from: EMAIL_FROM };
  }
  return {
    appEnv: readPortalEnv(source).appEnv,
    sending,
    ownerAlertEmail: OWNER_ALERT_EMAIL ?? null,
    webhookSecret: RESEND_WEBHOOK_SECRET ?? null,
    drainSecret: EMAIL_DRAIN_SECRET ?? null,
  };
}

export type FormEnv = {
  appEnv: AppEnv;
  /** Checks each form's Turnstile token. Unset means the forms can't save. */
  turnstileSecret: string | null;
  /** Keyed into each sender's address before it's stored, so the address itself never is. */
  ipSalt: string | null;
  /**
   * Where a new message's alert goes: the youth inbox, or on staging the
   * owner alert address. Null when email is off or there's nowhere to send
   * it, and then the message waits for the daily digest.
   */
  alertTo: string | null;
};

// Cloudflare's published test secrets, like 1x0000000000000000000000000000000AA, which pass or fail every token.
const turnstileTestSecret = /^\dx0+AA$/;

const formSchema = z.object({
  TURNSTILE_SECRET_KEY: blankAsMissing.pipe(z.string().optional()).optional(),
  FORM_IP_SALT: blankAsMissing.pipe(z.string().min(32, "must be at least 32 characters").optional()).optional(),
  YOUTH_INBOX_EMAIL: blankAsMissing.pipe(emailAddress.toLowerCase().optional()).optional(),
});

/** The live site: a production build, not staging, and not on the local Supabase stack. */
function isLive(source: Record<string, string | undefined>): boolean {
  if (source.NODE_ENV !== "production" || source.APP_ENV?.trim() === "staging") return false;
  return !loopback.test(source.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "");
}

/**
 * The public forms' settings, naming any bad one in the error. The live
 * site refuses Cloudflare's test secrets, which would let every bot
 * through.
 */
export function readFormEnv(source: Record<string, string | undefined> = process.env): FormEnv {
  const result = formSchema.safeParse(source);
  const problems = result.error?.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`) ?? [];
  const secret = result.data?.TURNSTILE_SECRET_KEY;
  if (secret && isLive(source) && turnstileTestSecret.test(secret)) {
    problems.push("TURNSTILE_SECRET_KEY must be the real secret in production, not a test one");
  }
  if (!result.success || problems.length > 0) {
    throw new Error(`Invalid environment variables: ${problems.join("; ")}`);
  }
  const { FORM_IP_SALT, YOUTH_INBOX_EMAIL } = result.data;
  const email = readEmailEnv(source);
  const inbox = email.appEnv === "staging" ? email.ownerAlertEmail : (YOUTH_INBOX_EMAIL ?? null);
  return {
    appEnv: email.appEnv,
    turnstileSecret: secret ?? null,
    ipSalt: FORM_IP_SALT ?? null,
    alertTo: email.sending ? inbox : null,
  };
}

/** Thrown by a write on staging. Its message is safe to show. */
export class ReadOnlyError extends Error {
  constructor() {
    super("This is the staging copy of the portal, so it can't save changes. Use the real portal to make them.");
    this.name = "ReadOnlyError";
  }
}

/** Stops a server write on staging. Call it first in every server action that changes data. */
export function assertWritable(source: Record<string, string | undefined> = process.env): void {
  if (readPortalEnv(source).appEnv === "staging") throw new ReadOnlyError();
}
