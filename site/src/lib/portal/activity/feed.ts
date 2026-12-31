import type { Database, Json } from "@/lib/database.types";
import {
  formatDate,
  formatDayLabel,
  formatTime,
  formatWeekdayDate,
  isIsoDate,
  laDateOf,
  laTimeOf,
  type IsoDate,
} from "@/lib/dates";
import { formatCents } from "@/lib/money";
import { toCsv, type CsvValue } from "@/lib/portal/csv";
import { backupSizes, readBackupSizes } from "@/lib/portal/home/backup";
import { KIND_LABELS, OUTCOME_LABELS, STATUS_LABELS } from "@/lib/portal/messages/list";
import { APP_ROLES, ROLE_LABELS, sortRoles, type AppRole } from "@/lib/portal/roles";
import { STATUS_LABELS as SIGN_UP_LABELS } from "@/lib/portal/sign-ups/list";
import { ACTIVITY_SCOPES, SCOPE_LABELS, type ActivityScope } from "./filters";
import {
  INCOME_METHOD_LABELS,
  incomeLine,
  isIncomeType,
  MIXED_LABEL,
  PAYBACK_KIND_LABELS,
  quarterLabel,
  titheImportLine,
  titheImportOf,
  titheImportTitle,
  weekLabel,
  YOUTH_KIND_LABELS,
  type IncomeSubject,
} from "./income";
import {
  describeRequestChanges,
  eventFilename,
  formatRequestNumber,
  REQUEST_ACTION_LABELS,
  requestEventTitle,
  requestTitle,
  type RequestStatus,
  type RequestType,
} from "./requests";

/**
 * Turns activity_feed rows into what the Activity screen and its download
 * show. Finance rows read the way finances words them. Everything else is
 * worded from its action and changes, since the log keeps no sentences.
 */

type RawFeedRow = Database["public"]["Views"]["activity_feed"]["Row"];

/** A feed row with what every row has. The view's columns are all nullable. */
export type FeedRow = {
  id: string;
  created_at: string;
  scope: ActivityScope;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_name: string | null;
  changes: Json | null;
  note: string | null;
  from_status: RequestStatus | null;
  to_status: RequestStatus | null;
};

export function toFeedRow(raw: RawFeedRow): FeedRow | null {
  const { id, created_at, action, entity_type } = raw;
  const scope = ACTIVITY_SCOPES.find((known) => known === raw.scope);
  if (!id || !created_at || !action || !entity_type || !scope) return null;
  return { ...raw, id, created_at, scope, action, entity_type };
}

/** A request as the feed names it. */
export type FeedRequest = {
  id: string;
  request_number: number;
  type: RequestType;
  amount_cents: number;
  vendor: string | null;
  description: string | null;
  payee_name: string | null;
};

/** What wording the feed needs beyond the rows themselves. */
export type FeedContext = {
  meId: string;
  /** Everyone's name by user ID. */
  names: ReadonlyMap<string, string>;
  /** The requests finance rows are about, by ID. */
  requests: ReadonlyMap<string, FeedRequest>;
  /** Payees that request edits name, by ID. */
  payeeNames: ReadonlyMap<string, string>;
  /** Each invite's account, so an invite reads and groups as its person. */
  inviteUsers: ReadonlyMap<string, string>;
  /** The tithes, event income, cafe weeks, and church paybacks finance rows are about, by ID. */
  income: ReadonlyMap<string, IncomeSubject>;
  /** Null when someone has no finances link to follow. */
  financesUrl: string | null;
  /** Only owners have people pages to open. */
  canOpenPeople: boolean;
  today: IsoDate;
};

function isRecord(value: Json | null | undefined): value is { [key: string]: Json | undefined } {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRequestRow(row: Pick<FeedRow, "action">): boolean {
  return row.action.startsWith("request.");
}

/** The finance action without the feed's "request." prefix. */
function requestAction(row: Pick<FeedRow, "action">): string {
  return row.action.slice("request.".length);
}

/** One field's before and after. Null means that side isn't shown, as for something new or deleted. */
export type FieldChange = { label: string; from: string | null; to: string | null };

function changeOf(row: Pick<FeedRow, "changes">, field: string): { from?: Json; to?: Json } | null {
  const change = isRecord(row.changes) ? row.changes[field] : null;
  return isRecord(change) ? change : null;
}

const FIXED_TITLES: Partial<Record<string, string>> = {
  "user.created": "Account created",
  "user.deleted": "Account deleted",
  "invite.created": "Invited",
  "invite.deleted": "Invite removed",
  "auth.signed_in": "Signed in",
  "export.downloaded": "Report downloaded",
  "activity.exported": "Activity downloaded",
  "backup.completed": "Backup saved",
  "night_off.created": "Youth turned off",
  "night_off.deleted": "Youth back on",
};

/** How anything else the log takes reads, like "event.created" as "Event added". */
const VERB_WORDS: Partial<Record<string, string>> = {
  created: "added",
  updated: "changed",
  deleted: "removed",
};

/** What the site calls things whose table names say otherwise. */
const NOUNS: Partial<Record<string, string>> = {
  post: "Heads-up",
  cafe_payback: "Church payback",
  event_signup: "Sign-up settings",
  registration: "Sign-up",
};

/** A heads-up or event going out, being cancelled, or coming back, which says more than "changed". */
function contentStatusChange(row: Pick<FeedRow, "action" | "changes">): "published" | "cancelled" | "back on" | null {
  if (row.action !== "post.updated" && row.action !== "event.updated") return null;
  const status = changeOf(row, "status");
  if (status?.from === "cancelled" && status.to === "published") return "back on";
  return status?.to === "published" || status?.to === "cancelled" ? status.to : null;
}

/**
 * A message's triage. Only the Messages role sees these rows, and the log
 * keeps the kind of message, never who sent it.
 */
function messageTitle(row: Pick<FeedRow, "changes">): string {
  const status = changeOf(row, "status");
  if (status?.to === "handled") return "Message handled";
  if (status?.to === "spam") return "Marked as spam";
  if (status?.from === "handled" || status?.from === "spam") return "Message reopened";
  if (status?.to === "in_progress") return "Message picked up";
  if (status?.to === "new") return "Message moved back to New";
  const assigned = changeOf(row, "assigned_to");
  if (assigned) return assigned.to == null ? "Message unassigned" : "Message assigned";
  const outcome = changeOf(row, "outcome");
  if (outcome) return outcome.to == null ? "Serve outcome cleared" : "Serve outcome set";
  return "Message changed";
}

/** A sign-up for an event. Only owners see these rows, and the log never keeps whose it is. */
function signUpTitle(row: Pick<FeedRow, "changes">): string {
  const status = changeOf(row, "status")?.to;
  if (status === "cancelled") return "Sign-up cancelled";
  if (status === "waitlisted") return "Sign-up moved to the waitlist";
  if (status === "unpaid") return "Sign-up moved to Not paid";
  // Marking someone paid can give them a spot too, and the money is the news.
  const paid = changeOf(row, "paid_at");
  if (paid && paid.to != null) return "Sign-up marked paid";
  if (status === "registered") return "Sign-up given a spot";
  if (paid) return "Sign-up marked not paid";
  return "Sign-up changed";
}

/**
 * Whether youth income was a tithe or an event's: what the row logged, or
 * for an edit that didn't change it, what the entry is.
 */
function youthKindOf(
  row: Pick<FeedRow, "action" | "changes" | "entity_id">,
  income: ReadonlyMap<string, IncomeSubject>,
): string | undefined {
  const kind = changeOf(row, "kind");
  const logged = row.action === "youth_income.deleted" ? kind?.from : kind?.to;
  if (typeof logged === "string") return logged;
  const subject = row.entity_id ? income.get(row.entity_id) : undefined;
  return subject?.type === "youth_income" ? subject.entry.kind : undefined;
}

/** One event's headline. `income` tells a tithe's edit from an event's when the edit doesn't say. */
export function eventTitle(
  row: Pick<FeedRow, "action" | "from_status" | "changes" | "entity_id">,
  income: ReadonlyMap<string, IncomeSubject> = new Map(),
): string {
  if (isRequestRow(row)) return requestEventTitle({ action: requestAction(row), from_status: row.from_status });

  const fixed = FIXED_TITLES[row.action];
  if (fixed) return fixed;

  if (row.action === "user.updated") {
    const access = changeOf(row, "is_active");
    if (access) return access.to === false ? "Access removed" : "Access restored";
    return "Roles changed";
  }
  if (row.action === "invite.updated") {
    if (changeOf(row, "status")?.to === "accepted") return "Invite accepted";
    if (changeOf(row, "sent_count")) return "Invite resent";
    return "Invite changed";
  }
  if (row.action === "message.updated") return messageTitle(row);
  if (row.action === "registration.updated") return signUpTitle(row);
  if (row.action === "youth_income.imported") return titheImportTitle(titheImportOf(row));

  const [type, verb] = row.action.split(".");
  const word = verb ? VERB_WORDS[verb] : undefined;
  if (!type || !word) return row.action;
  if (type === "youth_income") {
    const kind = youthKindOf(row, income);
    if (kind === "tithe") return `Tithe ${word}`;
    if (kind === "event") return `Event income ${word}`;
  }
  const noun = NOUNS[type] ?? `${type.charAt(0).toUpperCase()}${type.slice(1).replaceAll("_", " ")}`;
  return `${noun} ${contentStatusChange(row) ?? word}`;
}

/**
 * A logged field worth showing: its label, how its value reads, and whether
 * a value is what every new row starts with, so it isn't worth showing on
 * something added or deleted.
 */
type LogField = {
  field: string;
  label: string;
  /** `names` has everyone's name by user ID, for fields that hold a person. */
  format: (value: Json | undefined, names: ReadonlyMap<string, string>) => string;
  isStartingValue: (value: Json | undefined) => boolean;
};

function formatRoles(value: Json | undefined): string {
  if (!Array.isArray(value)) return "None";
  const known = value.filter((role): role is AppRole => APP_ROLES.some((appRole) => appRole === role));
  const roles = sortRoles(known);
  return roles.length > 0 ? roles.map((role) => ROLE_LABELS[role]).join(", ") : "None";
}

/** A logged timestamp in Los Angeles, as just its date at midnight, which is how all-day events start. */
function formatInstant(value: Json | undefined): string {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return "None";
  const date = formatDate(laDateOf(value));
  return laTimeOf(value) === "00:00" ? date : `${date} at ${formatTime(value)}`;
}

/** A logged plain date, like a headcount's night or the last day to sign up. */
function formatNight(value: Json | undefined): string {
  return typeof value === "string" && isIsoDate(value) ? formatDate(value) : "None";
}

function formatText(value: Json | undefined): string {
  return typeof value === "string" && value !== "" ? value : "None";
}

/** A logged enum value by its label, or as logged if it has none. */
function formatLabel(labels: Readonly<Record<string, string>>, value: Json | undefined): string {
  if (typeof value !== "string") return "None";
  return Object.hasOwn(labels, value) ? labels[value] : value;
}

function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const ROLES: LogField = {
  field: "roles",
  label: "Roles",
  format: formatRoles,
  isStartingValue: (value) => !Array.isArray(value) || value.length === 0,
};

/** A heads-up's or event's status: Draft, Published, or Cancelled. */
const CONTENT_STATUS: LogField = {
  field: "status",
  label: "Status",
  format: (value) => (typeof value === "string" ? upperFirst(value) : "None"),
  isStartingValue: (value) => value === "draft",
};

/** The title names the item already, so it shows only when it changes. */
const TITLE: LogField = { field: "title", label: "Title", format: formatText, isStartingValue: () => true };

const STARTS: LogField = { field: "starts_at", label: "Starts", format: formatInstant, isStartingValue: () => false };
/** A question the sign-up form asks unless an owner turns it off. */
const ASKED: Pick<LogField, "format" | "isStartingValue"> = {
  format: (value) => (value === false ? "No" : "Yes"),
  isStartingValue: (value) => value !== false,
};

/** An income entry's line shows it whole, so its fields show only when they change. */
function incomeField(field: string, label: string, format: (value: Json | undefined) => string): LogField {
  return { field, label, format, isStartingValue: () => true };
}

function formatAmount(value: Json | undefined): string {
  return typeof value === "number" ? formatCents(value) : "None";
}

function formatPlainDate(value: Json | undefined): string {
  return typeof value === "string" && isIsoDate(value) ? formatDate(value) : "None";
}

/** How a cafe week got in. */
const SOURCE_LABELS: Readonly<Record<string, string>> = { manual: "By hand", square: "From Square" };

/** Logged fields worth showing for each kind of thing, in the order they show. */
const LOG_FIELDS: Partial<Record<string, readonly LogField[]>> = {
  user: [
    ROLES,
    {
      field: "is_active",
      label: "Access",
      format: (value) => (value === true ? "Active" : "Removed"),
      isStartingValue: (value) => value === true,
    },
  ],
  invite: [
    ROLES,
    {
      field: "status",
      label: "Invite",
      format: (value) => (value === "pending" ? "Pending" : value === "accepted" ? "Accepted" : formatText(value)),
      isStartingValue: (value) => value === "pending",
    },
    {
      field: "sent_count",
      label: "Times sent",
      format: (value) => String(value ?? 0),
      isStartingValue: (value) => typeof value !== "number" || value <= 1,
    },
  ],
  post: [
    CONTENT_STATUS,
    TITLE,
    STARTS,
    { field: "ends_at", label: "Ends", format: formatInstant, isStartingValue: () => false },
  ],
  event: [
    CONTENT_STATUS,
    TITLE,
    STARTS,
    { field: "cancel_reason", label: "Reason", format: formatText, isStartingValue: (value) => value == null },
  ],
  headcount: [
    // The night names the item already, so it shows only when it moves.
    { field: "night", label: "Night", format: formatNight, isStartingValue: () => true },
    { field: "total", label: "Count", format: (value) => String(value ?? "None"), isStartingValue: () => false },
    { field: "note", label: "Note", format: formatText, isStartingValue: (value) => value == null },
    {
      field: "combined",
      label: "Combined event",
      format: (value) => (value === true ? "Yes" : "No"),
      isStartingValue: (value) => value !== true,
    },
  ],
  event_signup: [
    {
      field: "is_open",
      label: "Sign-ups",
      format: (value) => (value === true ? "On" : "Off"),
      isStartingValue: (value) => value !== true,
    },
    { field: "spots", label: "Spots", format: (value) => String(value ?? "No limit"), isStartingValue: () => false },
    {
      field: "price_cents",
      label: "Price",
      format: (value) => (typeof value === "number" ? formatCents(value) : "None"),
      isStartingValue: (value) => value == null,
    },
    { field: "min_age", label: "Youngest age", format: (value) => String(value ?? "None"), isStartingValue: () => false },
    { field: "closes_on", label: "Last day", format: formatNight, isStartingValue: (value) => value == null },
    { field: "ask_emergency", label: "Asks for an emergency contact", ...ASKED },
    { field: "ask_food", label: "Asks about food", ...ASKED },
    { field: "ask_other", label: "Asks if there's anything else", ...ASKED },
  ],
  registration: [
    {
      field: "status",
      label: "Status",
      format: (value) => formatLabel(SIGN_UP_LABELS, value),
      isStartingValue: () => true,
    },
    {
      field: "paid_at",
      label: "Paid",
      format: (value) => (value == null ? "No" : "Yes"),
      isStartingValue: (value) => value == null,
    },
  ],
  message: [
    {
      field: "status",
      label: "Status",
      format: (value) => formatLabel(STATUS_LABELS, value),
      isStartingValue: (value) => value === "new",
    },
    {
      field: "outcome",
      label: "Outcome",
      format: (value) => formatLabel(OUTCOME_LABELS, value),
      isStartingValue: (value) => value == null,
    },
    {
      field: "assigned_to",
      label: "Assigned to",
      format: (value, names) => (typeof value === "string" ? (names.get(value) ?? "Someone") : "Nobody"),
      isStartingValue: (value) => value == null,
    },
  ],
  // In the words finances' forms use.
  youth_income: [
    incomeField("amount_cents", "Amount", formatAmount),
    incomeField("received_on", "Date given", formatPlainDate),
    incomeField("kind", "What it was", (value) => formatLabel(YOUTH_KIND_LABELS, value)),
    incomeField("event_name", "Event name", formatText),
    incomeField("method", "How it came in", (value) =>
      value == null ? MIXED_LABEL : formatLabel(INCOME_METHOD_LABELS, value),
    ),
  ],
  cafe_week: [
    incomeField("week_ending", "Week", (value) =>
      typeof value === "string" && isIsoDate(value) ? weekLabel(value) : "None",
    ),
    incomeField("sales_cents", "Gross sales", formatAmount),
    incomeField("discounts_cents", "Discounts & comps", formatAmount),
    incomeField("tips_cents", "Tips", formatAmount),
    incomeField("fees_cents", "Fees", formatAmount),
    incomeField("returns_cents", "Returns", formatAmount),
    incomeField("gift_card_sales_cents", "Gift card sales", formatAmount),
    incomeField("gift_card_redeemed_cents", "Gift card redeemed", formatAmount),
    incomeField("taxes_cents", "Taxes", formatAmount),
    incomeField("source", "Entered", (value) => formatLabel(SOURCE_LABELS, value)),
    incomeField("note", "Note", formatText),
  ],
  cafe_payback: [
    incomeField("kind", "For", (value) => formatLabel(PAYBACK_KIND_LABELS, value)),
    incomeField("quarter_start", "Quarter", (value) =>
      typeof value === "string" && isIsoDate(value) ? quarterLabel(value) : "None",
    ),
    incomeField("received_on", "Date received", formatPlainDate),
    incomeField("amount_cents", "Amount", formatAmount),
    incomeField("note", "Note", formatText),
  ],
  // The line names the tag, so its name shows only when it's renamed. A
  // rename or delete also says how many requests the tag was on.
  tag: [
    { field: "name", label: "Name", format: formatText, isStartingValue: () => true },
    {
      field: "requests",
      label: "Requests",
      format: (value) => (typeof value === "number" ? value.toLocaleString("en-US") : "None"),
      isStartingValue: (value) => value === 0,
    },
  ],
};

function describeLogChanges(
  row: Pick<FeedRow, "action" | "changes">,
  names: ReadonlyMap<string, string>,
): FieldChange[] {
  const [type, verb] = row.action.split(".");
  return (LOG_FIELDS[type] ?? []).flatMap(({ field, label, format, isStartingValue }): FieldChange[] => {
    const change = changeOf(row, field);
    if (!change) return [];
    if (verb === "created") {
      return isStartingValue(change.to) ? [] : [{ label, from: null, to: format(change.to, names) }];
    }
    if (verb === "deleted") {
      return isStartingValue(change.from) ? [] : [{ label, from: format(change.from, names), to: null }];
    }
    // Logged alongside the change rather than changed, like a renamed tag's request count.
    if (change.from === change.to) {
      return isStartingValue(change.to) ? [] : [{ label, from: null, to: format(change.to, names) }];
    }
    return [{ label, from: format(change.from, names), to: format(change.to, names) }];
  });
}

/** The before and after of each field an event changed, ready to show. */
export function eventChanges(
  row: Pick<FeedRow, "action" | "changes">,
  payeeNames: ReadonlyMap<string, string> = new Map(),
  names: ReadonlyMap<string, string> = new Map(),
): FieldChange[] {
  if (!isRequestRow(row)) return describeLogChanges(row, names);
  return describeRequestChanges({ action: requestAction(row), changes: row.changes }, payeeNames).map(
    ({ label, from, to }) => ({ label, from, to }),
  );
}

/** Events closer together than this, on one thing by one person, show as one item. */
const BURST_MS = 5 * 60 * 1000;
/** Changes to this many things at the same instant, like an import, show as one item. */
const BULK_SUBJECTS = 3;

export type ActivityItem = {
  /** "single": one thing's events close together. "bulk": many things changed at once. */
  type: "single" | "bulk";
  /** The newest event's ID. */
  key: string;
  /** When the newest event happened, which is where the item goes in the feed. */
  created_at: string;
  /** Oldest first. */
  events: FeedRow[];
};

/** What an event is about. An invite is about its person, so inviting someone reads as one thing. */
function subjectKey(row: FeedRow, inviteUsers: ReadonlyMap<string, string>): string {
  if (row.entity_type === "invite" && row.entity_id) {
    const userId = inviteUsers.get(row.entity_id);
    if (userId) return `user|${userId}`;
  }
  return row.entity_id ? `${row.entity_type}|${row.entity_id}` : `row|${row.id}`;
}

/** The order things happen in, for events at the same instant. */
const ACTION_ORDER = [
  ...Object.keys(REQUEST_ACTION_LABELS).map((action) => `request.${action}`),
  "user.created",
  "user.updated",
  "invite.created",
  "invite.updated",
  "auth.signed_in",
  "invite.deleted",
  "user.deleted",
];

function actionRank(action: string): number {
  const rank = ACTION_ORDER.indexOf(action);
  return rank === -1 ? ACTION_ORDER.length : rank;
}

/**
 * Newest-first rows as feed items, the way finances groups a request's
 * history: one person's events on one thing go together while each is
 * within 5 minutes of the last and on the same LA day. An event with no
 * one behind it, like the account an invite makes, joins whoever's item it
 * belongs with. Events at one instant by one person across 3 or more
 * things, which only an import makes, go together as a bulk item.
 */
export function groupActivity(rows: readonly FeedRow[], inviteUsers: ReadonlyMap<string, string>): ActivityItem[] {
  const instantOf = (row: FeedRow) => `${row.actor_id}|${row.created_at}`;
  const subjectsAt = new Map<string, Set<string>>();
  for (const row of rows) {
    const subjects = subjectsAt.get(instantOf(row)) ?? new Set();
    subjectsAt.set(instantOf(row), subjects.add(subjectKey(row, inviteUsers)));
  }

  const items: ActivityItem[] = [];
  const bulks = new Map<string, ActivityItem>();
  // Each subject's newest item, which older events can join, and who it's by.
  const bursts = new Map<string, { item: ActivityItem; actor: string | null }>();
  const start = (type: ActivityItem["type"], row: FeedRow) => {
    const item: ActivityItem = { type, key: row.id, created_at: row.created_at, events: [row] };
    items.push(item);
    return item;
  };

  for (const row of rows) {
    const instant = instantOf(row);
    if (subjectsAt.get(instant)!.size >= BULK_SUBJECTS) {
      const bulk = bulks.get(instant);
      if (bulk) bulk.events.push(row);
      else bulks.set(instant, start("bulk", row));
      continue;
    }

    const subject = subjectKey(row, inviteUsers);
    const burst = bursts.get(subject);
    const oldest = burst?.item.events.at(-1);
    if (
      burst &&
      oldest &&
      Date.parse(oldest.created_at) - Date.parse(row.created_at) <= BURST_MS &&
      laDateOf(oldest.created_at) === laDateOf(row.created_at) &&
      (row.actor_id === null || burst.actor === null || row.actor_id === burst.actor)
    ) {
      burst.item.events.push(row);
      burst.actor ??= row.actor_id;
    } else {
      bursts.set(subject, { item: start("single", row), actor: row.actor_id });
    }
  }

  // Oldest first. Events at the same instant go in the order things happen,
  // and otherwise keep the feed's order, reversed.
  for (const item of items) {
    const position = new Map(item.events.map((row, index) => [row, index]));
    item.events.sort(
      (a, b) =>
        Date.parse(a.created_at) - Date.parse(b.created_at) ||
        actionRank(a.action) - actionRank(b.action) ||
        position.get(b)! - position.get(a)!,
    );
  }
  return items;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

const FILE_COUNT_TITLES: Partial<Record<string, (count: number) => string>> = {
  "request.receipt_added": (count) => `${count} files added`,
  "request.receipt_removed": (count) => `${count} files removed`,
};

/** Rows an invite makes on its own, which "Invited" already says. */
function isPartOfInvite(row: FeedRow): boolean {
  return row.action === "user.created" || (row.action === "user.updated" && eventTitle(row) === "Roles changed");
}

/**
 * An item's headline. One event keeps its own title. A burst lists each
 * action once, in order, counting files: "Created, 2 files added". A bulk
 * item says how many things it touched.
 */
export function itemTitle(
  item: Pick<ActivityItem, "type" | "events">,
  income: ReadonlyMap<string, IncomeSubject> = new Map(),
): string {
  if (item.type === "bulk") {
    const count = new Set(item.events.map((row) => `${row.entity_type}|${row.entity_id}`)).size;
    if (!item.events.every(isRequestRow)) return `${count} changes at once`;
    const actions = new Set(item.events.map(requestAction));
    const imported = [...actions].every((action) => action === "created" || action === "recorded_paid");
    if (imported && actions.has("recorded_paid")) return `Imported ${count} paid requests`;
    if (actions.size === 1 && actions.has("created")) return `Created ${count} requests at once`;
    return `Changed ${count} requests at once`;
  }

  const invited = item.events.some((row) => row.action === "invite.created");
  const events = invited ? item.events.filter((row) => !isPartOfInvite(row)) : item.events;
  if (events.length === 1) return eventTitle(events[0], income);

  const counts = new Map<string, { row: FeedRow; count: number }>();
  for (const row of events) {
    const key = row.action in FILE_COUNT_TITLES ? row.action : eventTitle(row, income);
    const entry = counts.get(key);
    if (entry) entry.count += 1;
    else counts.set(key, { row, count: 1 });
  }
  const parts = [...counts.values()].map(({ row, count }) => {
    const counted = FILE_COUNT_TITLES[row.action];
    return count > 1 && counted ? counted(count) : eventTitle(row, income);
  });
  return upperFirst(parts.map(lowerFirst).join(", "));
}

/** Which actions say the most about an item, most first. */
const LEAD_ACTIONS: readonly (readonly string[])[] = [
  ["request.paid", "request.recorded_paid", "request.unpaid"],
  [
    "request.submitted",
    "request.approved",
    "request.unapproved",
    "request.info_requested",
    "request.rejected",
    "request.cancelled",
  ],
  ["request.receipt_added", "request.receipt_removed"],
  ["invite.created", "invite.updated", "invite.deleted"],
  ["user.deleted", "user.updated"],
];

/** The event that best sums up an item, for its icon: the latest of the kind that says the most. */
function leadEvent(events: readonly FeedRow[]): FeedRow {
  for (const actions of LEAD_ACTIONS) {
    const found = events.findLast((row) => actions.includes(row.action));
    if (found) return found;
  }
  return events[events.length - 1];
}

/** The picture beside an item. The screen picks the icon for each. */
export type ActivityIcon =
  | "created"
  | "edited"
  | "submitted"
  | "approved"
  | "paid"
  | "question"
  | "rejected"
  | "cancelled"
  | "undo"
  | "file"
  | "bulk"
  | "person"
  | "roles"
  | "access_removed"
  | "access_restored"
  | "invite"
  | "sign_in"
  | "download"
  | "backup"
  | "income"
  | "cafe"
  | "payback"
  | "deleted";

const ACTION_ICONS: Partial<Record<string, ActivityIcon>> = {
  "request.created": "created",
  "request.updated": "edited",
  "request.corrected": "edited",
  "request.tagged": "edited",
  "request.submitted": "submitted",
  "request.approved": "approved",
  "request.recorded_paid": "paid",
  "request.paid": "paid",
  "request.info_requested": "question",
  "request.rejected": "rejected",
  "request.cancelled": "cancelled",
  "request.unapproved": "undo",
  "request.unpaid": "undo",
  "request.receipt_added": "file",
  "request.receipt_removed": "file",
  "user.created": "person",
  "user.deleted": "deleted",
  "invite.created": "invite",
  "invite.updated": "invite",
  "invite.deleted": "invite",
  "auth.signed_in": "sign_in",
  "export.downloaded": "download",
  "activity.exported": "download",
  "backup.completed": "backup",
};

/** A message's triage, by what its title says happened. */
const MESSAGE_ICONS: Partial<Record<string, ActivityIcon>> = {
  "Message handled": "approved",
  "Marked as spam": "rejected",
  "Message reopened": "undo",
  "Message moved back to New": "undo",
  "Message assigned": "person",
  "Message unassigned": "person",
};

/** A sign-up's change, by where it went. */
const SIGN_UP_ICONS: Partial<Record<string, ActivityIcon>> = {
  "Sign-up marked paid": "paid",
  "Sign-up marked not paid": "undo",
  "Sign-up given a spot": "approved",
  "Sign-up moved to the waitlist": "undo",
  "Sign-up moved to Not paid": "undo",
  "Sign-up cancelled": "cancelled",
};

function iconOf(row: FeedRow): ActivityIcon {
  if (row.action === "registration.updated") return SIGN_UP_ICONS[eventTitle(row)] ?? "edited";
  if (row.action === "message.updated") return MESSAGE_ICONS[eventTitle(row)] ?? "edited";
  if (row.action === "user.updated") {
    const title = eventTitle(row);
    if (title === "Access removed") return "access_removed";
    if (title === "Access restored") return "access_restored";
    return "roles";
  }
  if (row.action === "youth_income.imported") return "bulk";
  if (row.entity_type === "youth_income") return "income";
  if (row.entity_type === "cafe_week") return "cafe";
  if (row.entity_type === "cafe_payback") return "payback";
  const status = contentStatusChange(row);
  if (status) return status === "published" ? "submitted" : status === "cancelled" ? "cancelled" : "undo";
  const icon = ACTION_ICONS[row.action];
  if (icon) return icon;
  const verb = row.action.split(".")[1];
  return verb === "created" ? "created" : verb === "deleted" ? "deleted" : "edited";
}

/** "R-0012 · Test Payee · $12.00 · Costco" */
function requestLine(request: FeedRequest): string {
  return [
    formatRequestNumber(request.request_number),
    request.payee_name ?? "Unknown payee",
    formatCents(request.amount_cents),
    requestTitle(request),
  ].join(" · ");
}

const MISSING_REQUEST = "A request that's gone";

/** The person a row is about, for accounts, invites, and sign-ins. */
function personOf(row: FeedRow, ctx: FeedContext): string | null {
  if (row.entity_type === "user") return row.entity_id;
  if (row.entity_type === "invite" && row.entity_id) return ctx.inviteUsers.get(row.entity_id) ?? null;
  return null;
}

/** What a row is about: a request, income, a person by their current name, a downloaded file, or a backup's sizes. */
function subjectOf(row: FeedRow, ctx: FeedContext): string | null {
  if (isRequestRow(row)) {
    const request = row.entity_id ? ctx.requests.get(row.entity_id) : undefined;
    return request ? requestLine(request) : MISSING_REQUEST;
  }
  if (row.entity_type === "user" || row.entity_type === "invite") {
    const person = personOf(row, ctx);
    return (person && ctx.names.get(person)) || row.entity_name || "Someone";
  }
  if (row.action === "youth_income.imported") {
    const imported = titheImportOf(row);
    return imported ? titheImportLine(imported) : null;
  }
  if (isIncomeType(row.entity_type)) {
    return incomeLine(row.entity_id ? ctx.income.get(row.entity_id) : undefined, ctx.today);
  }
  if (row.action === "export.downloaded") return row.entity_name ?? "A finance report";
  if (row.action === "backup.completed") {
    const sizes = readBackupSizes(row.changes);
    return sizes ? backupSizes(sizes) : null;
  }
  if (row.entity_type === "message") {
    const kind = row.entity_name && Object.hasOwn(KIND_LABELS, row.entity_name) ? row.entity_name : null;
    return kind ? `${formatLabel(KIND_LABELS, kind)} message` : "A message";
  }
  if ((row.entity_type === "headcount" || row.entity_type === "night_off") && row.entity_name && isIsoDate(row.entity_name)) {
    return formatWeekdayDate(row.entity_name, ctx.today);
  }
  return row.entity_name;
}

export type ItemLink = { href: string; label: string };

function linkOf(row: FeedRow, ctx: FeedContext): ItemLink | null {
  if (isRequestRow(row)) {
    if (!ctx.financesUrl || !row.entity_id || !ctx.requests.has(row.entity_id)) return null;
    return { href: `${ctx.financesUrl}/admin/requests/${row.entity_id}`, label: "Open in Finances" };
  }
  // An import's tithes are on the Income page, still there or not.
  if (row.action === "youth_income.imported") {
    return ctx.financesUrl ? { href: `${ctx.financesUrl}/admin/income`, label: "Open in Finances" } : null;
  }
  if (isIncomeType(row.entity_type)) {
    const subject = row.entity_id ? ctx.income.get(row.entity_id) : undefined;
    if (!ctx.financesUrl || !subject || subject.deleted) return null;
    const tab = subject.type === "youth_income" ? "" : "?tab=cafe";
    return { href: `${ctx.financesUrl}/admin/income${tab}`, label: "Open in Finances" };
  }
  if (row.entity_type === "message" && row.entity_id) return { href: `/messages/${row.entity_id}`, label: "Open message" };
  if (row.entity_type === "night_off") return { href: "/events", label: "Open calendar" };
  // The row names the settings, not which event they're for.
  if (row.entity_type === "event_signup") return { href: "/events", label: "Open events" };
  if (row.entity_type === "registration" && row.entity_id && row.action !== "registration.deleted") {
    return { href: `/events/sign-up/${row.entity_id}`, label: "Open sign-up" };
  }
  const person = personOf(row, ctx);
  // Someone deleted has no page left to open.
  if (ctx.canOpenPeople && person && ctx.names.has(person)) return { href: `/people/${person}`, label: "Open person" };
  return null;
}

/** One event in an item's details. */
export type EventView = {
  key: string;
  title: string;
  time: string;
  changes: FieldChange[];
  filename: string | null;
  note: string | null;
};

/** One feed item, ready for the screen. Plain data, so it can go to the client. */
export type EntryView = {
  key: string;
  createdAt: string;
  time: string;
  /** e.g. "Today at 7:02 PM", for the details. */
  when: string;
  scope: ActivityScope;
  icon: ActivityIcon;
  title: string;
  subject: string | null;
  /** "by Test Owner", left off when it's you, no one, or the person the item is about. */
  byline: string | null;
  /** Who did it, for the details: "You", a name, or null when no one did. */
  actor: string | null;
  /** Oldest first. */
  events: EventView[];
  link: ItemLink | null;
  /** A bulk item's things, with links where there are any. */
  related: { label: string; href: string | null }[];
  /** What a bulk item touched, counted by kind: "11 requests", "7 events, 4 heads-ups". */
  relatedSummary: string | null;
};

export type DayView = { date: IsoDate; label: string; entries: EntryView[] };

function actorName(actorId: string | null, ctx: FeedContext): string | null {
  if (!actorId) return null;
  if (actorId === ctx.meId) return "You";
  return ctx.names.get(actorId) ?? "Someone";
}

function eventView(row: FeedRow, ctx: FeedContext): EventView {
  return {
    key: row.id,
    title: eventTitle(row, ctx.income),
    time: formatTime(row.created_at),
    changes: eventChanges(row, ctx.payeeNames, ctx.names),
    filename: isRequestRow(row) ? eventFilename({ action: requestAction(row), changes: row.changes }) : null,
    note: row.note,
  };
}

function relatedOf(item: ActivityItem, ctx: FeedContext): EntryView["related"] {
  const rows = [...new Map(item.events.map((row) => [`${row.entity_type}|${row.entity_id}`, row])).values()];
  const numberOf = (row: FeedRow) =>
    (row.entity_id && ctx.requests.get(row.entity_id)?.request_number) || Number.MAX_SAFE_INTEGER;
  return rows
    .sort((a, b) => numberOf(a) - numberOf(b))
    .map((row) => ({ label: subjectOf(row, ctx) ?? eventTitle(row, ctx.income), href: linkOf(row, ctx)?.href ?? null }));
}

/** Each kind of thing, as one and as many. */
const COUNT_NOUNS: Partial<Record<string, readonly [string, string]>> = {
  request: ["request", "requests"],
  post: ["heads-up", "heads-ups"],
  event: ["event", "events"],
  user: ["person", "people"],
  invite: ["invite", "invites"],
  message: ["message", "messages"],
  youth_income: ["youth entry", "youth entries"],
  cafe_week: ["cafe week", "cafe weeks"],
  cafe_payback: ["church payback", "church paybacks"],
  tag: ["tag", "tags"],
  headcount: ["headcount", "headcounts"],
  night_off: ["night", "nights"],
  event_signup: ["event's sign-up settings", "events' sign-up settings"],
  registration: ["sign-up", "sign-ups"],
};

/** Counts an item's things by kind, most first. */
function relatedSummaryOf(item: ActivityItem): string {
  const kinds = new Map<string, Set<string | null>>();
  for (const row of item.events) {
    kinds.set(row.entity_type, (kinds.get(row.entity_type) ?? new Set()).add(row.entity_id));
  }
  return [...kinds]
    .map(([type, ids]) => ({ type, count: ids.size }))
    .sort((a, b) => b.count - a.count)
    .map(({ type, count }) => {
      const [one, many] = COUNT_NOUNS[type] ?? ["thing", "things"];
      return `${count} ${count === 1 ? one : many}`;
    })
    .join(", ");
}

function entryView(item: ActivityItem, ctx: FeedContext): EntryView {
  const lead = leadEvent(item.events);
  const actorId = lead.actor_id ?? item.events.find((row) => row.actor_id)?.actor_id ?? null;
  const actor = actorName(actorId, ctx);
  const bulk = item.type === "bulk";
  const hideByline = !actorId || actorId === ctx.meId || actorId === personOf(lead, ctx);
  const time = formatTime(item.created_at);

  return {
    key: item.key,
    createdAt: item.created_at,
    time,
    when: `${formatDayLabel(laDateOf(item.created_at), ctx.today)} at ${time}`,
    scope: lead.scope,
    icon: bulk ? "bulk" : iconOf(lead),
    title: itemTitle(item, ctx.income),
    subject: bulk ? null : subjectOf(lead, ctx),
    byline: hideByline ? null : `by ${actor}`,
    actor,
    events: item.events.map((row) => eventView(row, ctx)),
    link: bulk ? null : linkOf(lead, ctx),
    related: bulk ? relatedOf(item, ctx) : [],
    relatedSummary: bulk ? relatedSummaryOf(item) : null,
  };
}

/** Newest-first rows as items under a heading for each LA day. */
export function buildActivityDays(rows: readonly FeedRow[], ctx: FeedContext): DayView[] {
  const days: DayView[] = [];
  for (const item of groupActivity(rows, ctx.inviteUsers)) {
    const date = laDateOf(item.created_at);
    const entry = entryView(item, ctx);
    const last = days.at(-1);
    if (last?.date === date) last.entries.push(entry);
    else days.push({ date, label: formatDayLabel(date, ctx.today), entries: [entry] });
  }
  return days;
}

/** "Roles: None → Events", "Roles: Events" for something new, "Roles: was Owner" for something deleted. */
function changeText({ label, from, to }: FieldChange): string {
  if (from === null) return `${label}: ${to}`;
  if (to === null) return `${label}: was ${from}`;
  return `${label}: ${from} → ${to}`;
}

const CSV_HEADER = ["Date", "Time", "App", "Who", "What", "About", "Changes", "Note"];

/** The rows as a CSV file, one line per event, newest first. */
export function activityCsv(rows: readonly FeedRow[], ctx: FeedContext): string {
  const lines = rows.map((row): CsvValue[] => {
    const view = eventView(row, ctx);
    const changes = view.changes.map(changeText);
    if (view.filename) changes.push(`File: ${view.filename}`);
    return [
      laDateOf(row.created_at),
      view.time,
      SCOPE_LABELS[row.scope],
      row.actor_id ? (ctx.names.get(row.actor_id) ?? "Someone") : "",
      view.title,
      subjectOf(row, ctx),
      changes.join("; "),
      row.note,
    ];
  });
  return toCsv(CSV_HEADER, lines);
}
