import type { EmailAlert } from "@/lib/portal/email/summary";
import type { BackupStatus } from "./backup";
import type { ErrorsOverview } from "./errors";
import type { StorageOverview } from "./storage";

/**
 * What an owner's Home says about the parts that run on their own: email,
 * storage, backups, and errors. Home stays quiet while they're fine, and
 * names only what needs a look. The System screen has the rest.
 */

/** Errors stay on System for 30 days, but Home only brings up this week's. */
export const RECENT_ERROR_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/** What each part last said, or null for one that couldn't be read. */
export type SystemParts = {
  email: EmailAlert | null;
  storage: Pick<StorageOverview, "level" | "percent" | "database"> | null;
  backup: BackupStatus | null;
  errors: Pick<ErrorsOverview, "groups"> | null;
};

export type Attention = {
  /** "critical" once something has stopped or is about to. */
  level: "warning" | "critical";
  /** One short sentence for each part that needs a look. */
  lines: string[];
};

/** Null when there's nothing to look at. */
export function systemAttention(parts: SystemParts, now: Date): Attention | null {
  const { email, storage, backup, errors } = parts;
  const lines: string[] = [];
  let critical = false;

  if (email) {
    lines.push(`${email.title}.`);
    critical ||= email.level === "critical";
  }
  if (storage && storage.level !== "ok") {
    lines.push(`File storage is ${storage.percent}% full.`);
    critical ||= storage.level === "critical";
  }
  if (storage && storage.database.level !== "ok") {
    lines.push(`The database is ${storage.database.percent}% full.`);
    critical ||= storage.database.level === "critical";
  }
  if (backup?.state === "stale") {
    lines.push(`The last backup was ${backup.age}.`);
    critical = true;
  }
  const since = now.getTime() - RECENT_ERROR_DAYS * DAY_MS;
  const recent = errors?.groups.filter((group) => Date.parse(group.at) >= since) ?? [];
  if (recent.length > 0) lines.push("Something went wrong in the site or portal this week.");

  return lines.length > 0 ? { level: critical ? "critical" : "warning", lines } : null;
}
