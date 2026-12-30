"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRightIcon,
  BanIcon,
  BanknoteIcon,
  ChevronRightIcon,
  ChurchIcon,
  CircleCheckIcon,
  CircleXIcon,
  CoffeeIcon,
  DatabaseBackupIcon,
  DownloadIcon,
  FilePlusIcon,
  FileSpreadsheetIcon,
  HandCoinsIcon,
  LogInIcon,
  MailIcon,
  MessageCircleQuestionMarkIcon,
  PaperclipIcon,
  PencilIcon,
  SendIcon,
  ShieldCheckIcon,
  Trash2Icon,
  Undo2Icon,
  UserCheckIcon,
  UserPlusIcon,
  UserXIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { ROW_BUTTON, ROW_DETAIL, ROW_TITLE } from "@/components/portal/rows";
import { Button } from "@/components/portal/ui/button";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from "@/components/portal/ui/sheet";
import type { ActivityIcon, DayView, EntryView, EventView, FieldChange } from "@/lib/portal/activity/feed";
import { SCOPE_LABELS } from "@/lib/portal/activity/filters";

const ICONS: Record<ActivityIcon, LucideIcon> = {
  created: FilePlusIcon,
  edited: PencilIcon,
  submitted: SendIcon,
  approved: CircleCheckIcon,
  paid: BanknoteIcon,
  question: MessageCircleQuestionMarkIcon,
  rejected: CircleXIcon,
  cancelled: BanIcon,
  undo: Undo2Icon,
  file: PaperclipIcon,
  bulk: FileSpreadsheetIcon,
  person: UserPlusIcon,
  roles: ShieldCheckIcon,
  access_removed: UserXIcon,
  access_restored: UserCheckIcon,
  invite: MailIcon,
  sign_in: LogInIcon,
  download: DownloadIcon,
  backup: DatabaseBackupIcon,
  income: HandCoinsIcon,
  cafe: CoffeeIcon,
  payback: ChurchIcon,
  deleted: Trash2Icon,
};

const RELATED_LINK =
  "-mx-3 block truncate rounded-2xl px-3 py-3 outline-none hover:bg-muted focus-visible:ring-[3px] " +
  "focus-visible:ring-ring/50 focus-visible:ring-inset";

/**
 * Feed items under a heading for each day, newest first. Each opens a sheet
 * with what changed, who did it, and a link to the thing itself.
 */
export function ActivityFeed({ days, showScope }: { days: DayView[]; showScope: boolean }) {
  const [open, setOpen] = useState(false);
  // Kept after closing, so the sheet doesn't empty while it slides away.
  const [entry, setEntry] = useState<EntryView | null>(null);

  return (
    <div className="space-y-10 @4xl/main:space-y-12">
      {days.map((day) => (
        <section
          key={day.date}
          aria-labelledby={`day-${day.date}`}
          className="grid grid-cols-[minmax(0,1fr)] gap-2 @4xl/main:grid-cols-[13rem_minmax(0,1fr)] @4xl/main:gap-x-10"
        >
          <h2 id={`day-${day.date}`} className="section-title @4xl/main:pt-3 @4xl/main:text-xl">
            {day.label}
          </h2>
          <ul>
            {day.entries.map((item) => (
              <li key={item.key}>
                <EntryRow
                  entry={item}
                  showScope={showScope}
                  onOpen={() => {
                    setEntry(item);
                    setOpen(true);
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Sheet open={open} onOpenChange={setOpen}>
        <ResponsiveSheetContent>{entry && <EntryDetails entry={entry} />}</ResponsiveSheetContent>
      </Sheet>
    </div>
  );
}

/** The newest few without day headings, for Home. `at` is the time today, or the day before that. */
export function LatelyList({ entries }: { entries: { entry: EntryView; at: string }[] }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<EntryView | null>(null);

  return (
    <>
      <ul>
        {entries.map(({ entry, at }) => (
          <li key={entry.key}>
            <EntryRow
              entry={entry}
              at={at}
              showScope={false}
              onOpen={() => {
                setShown(entry);
                setOpen(true);
              }}
            />
          </li>
        ))}
      </ul>
      <Sheet open={open} onOpenChange={setOpen}>
        <ResponsiveSheetContent>{shown && <EntryDetails entry={shown} />}</ResponsiveSheetContent>
      </Sheet>
    </>
  );
}

function ItemIcon({ icon }: { icon: ActivityIcon }) {
  const Icon = ICONS[icon];
  return (
    <span
      aria-hidden
      className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border bg-background text-muted-foreground"
    >
      <Icon className="size-4" />
    </span>
  );
}

function EntryRow({
  entry,
  at = entry.time,
  showScope,
  onOpen,
}: {
  entry: EntryView;
  at?: string;
  showScope: boolean;
  onOpen: () => void;
}) {
  const meta = [showScope ? SCOPE_LABELS[entry.scope] : null, entry.byline].filter(Boolean).join(" · ");
  return (
    <button type="button" className={cn(ROW_BUTTON, "items-start gap-4")} aria-haspopup="dialog" onClick={onOpen}>
      <ItemIcon icon={entry.icon} />
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="flex items-baseline justify-between gap-3">
          <span className={cn("min-w-0", ROW_TITLE)}>{entry.title}</span>
          <time dateTime={entry.createdAt} className="shrink-0 text-sm text-muted-foreground tabular-nums">
            {at}
          </time>
        </span>
        {entry.subject && <span className={cn("block truncate", ROW_DETAIL)}>{entry.subject}</span>}
        {entry.relatedSummary && (
          <span className={cn("block truncate", ROW_DETAIL)}>{entry.relatedSummary}</span>
        )}
        {meta && <span className={cn("block", ROW_DETAIL)}>{meta}</span>}
      </span>
      <ChevronRightIcon className="mt-1.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}

function EntryDetails({ entry }: { entry: EntryView }) {
  const actor = entry.actor === "You" ? "you" : entry.actor;
  const several = entry.events.length > 1;
  const hasDetails = entry.events.some((event) => event.changes.length > 0 || event.filename || event.note);

  return (
    <>
      <SheetHeader>
        <SheetTitle>{entry.title}</SheetTitle>
        <SheetDescription>
          {entry.when}
          {actor && ` by ${actor}`}
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-6 px-5">
        {entry.subject && <p className="text-[1.0625rem] font-semibold break-words">{entry.subject}</p>}

        {several ? (
          <ol className="divide-y">
            {entry.events.map((event) => (
              <li key={event.key} className="space-y-2 py-4 first:pt-0">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{event.title}</span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{event.time}</span>
                </p>
                <EventDetails event={event} />
              </li>
            ))}
          </ol>
        ) : (
          hasDetails && <EventDetails event={entry.events[0]} />
        )}

        {entry.related.length > 0 && <RelatedList related={entry.related} summary={entry.relatedSummary} />}

        {entry.link && (
          <Button asChild variant="outline" className="w-full">
            {entry.link.href.startsWith("/") ? (
              <Link href={entry.link.href}>
                {entry.link.label}
                <ChevronRightIcon aria-hidden />
              </Link>
            ) : (
              <a href={entry.link.href}>
                {entry.link.label}
                <ArrowUpRightIcon aria-hidden />
              </a>
            )}
          </Button>
        )}
      </div>
    </>
  );
}

/** What an event says beyond its title: the file, each field's before and after, and the note. */
function EventDetails({ event }: { event: EventView }) {
  return (
    <>
      {event.filename && (
        <p className="flex items-start gap-2 break-words">
          <PaperclipIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          {event.filename}
        </p>
      )}
      {event.changes.length > 0 && (
        <dl className="space-y-3">
          {event.changes.map((change) => (
            <div key={change.label}>
              <dt className="text-sm text-muted-foreground">{change.label}</dt>
              <dd className="break-words whitespace-pre-wrap">
                <ChangeText change={change} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {event.note && (
        <blockquote className="rounded-lg bg-card p-4 break-words whitespace-pre-wrap">{event.note}</blockquote>
      )}
    </>
  );
}

function ChangeText({ change }: { change: FieldChange }) {
  if (change.from === null) return change.to;
  if (change.to === null) {
    return (
      <>
        <span className="text-muted-foreground">Was</span> {change.from}
      </>
    );
  }
  return (
    <>
      <span className="text-muted-foreground line-through decoration-muted-foreground/60">{change.from}</span>{" "}
      <span aria-hidden>→</span>
      <span className="sr-only">changed to</span> {change.to}
    </>
  );
}

/** A bulk item's things, each opening where it can, like a request in finances. */
function RelatedList({ related, summary }: { related: EntryView["related"]; summary: string | null }) {
  return (
    <section aria-labelledby="related-heading" className="space-y-1">
      <h3 id="related-heading" className="font-semibold">
        {summary}
      </h3>
      <ul>
        {related.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            {item.href ? (
              <a href={item.href} className={RELATED_LINK}>
                {item.label}
              </a>
            ) : (
              <p className="truncate py-3 text-muted-foreground">{item.label}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
