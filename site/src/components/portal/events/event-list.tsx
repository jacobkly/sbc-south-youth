import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "cn";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import { todayInLA } from "@/lib/dates";
import { eventState, whenLabel, type EventRow } from "@/lib/portal/events/list";
import { spotsText, toCheckText, type SignUpEvent } from "@/lib/portal/sign-ups/list";

/** What sets an event apart: called off, going on now, or featured. */
export function EventBadges({
  event,
  now,
}: {
  event: Pick<EventRow, "status" | "starts_at" | "ends_at" | "featured">;
  now: Date;
}) {
  const state = eventState(event, now);
  // A past event's badges would only describe what it was.
  if (state === "past" || (state !== "cancelled" && state !== "happening" && !event.featured)) return null;
  return (
    <span className="flex flex-wrap gap-x-5 gap-y-1">
      {state === "cancelled" && <StatusWord tone="destructive">Cancelled</StatusWord>}
      {state === "happening" && <StatusWord tone="good">Happening now</StatusWord>}
      {event.featured && state !== "cancelled" && <StatusWord tone="muted">Featured</StatusWord>}
    </span>
  );
}

/** Events as rows, each opening its own page. */
export function EventRows({
  events,
  names,
  signUps,
  now,
}: {
  events: EventRow[];
  /** Everyone's names by id, for who added each one. Leave it out to not say. */
  names?: ReadonlyMap<string, string>;
  /** The sign-ups for the events that take them, by event. Only owners have any. */
  signUps?: ReadonlyMap<string, SignUpEvent>;
  now: Date;
}) {
  const today = todayInLA(now);
  return (
    <ul>
      {events.map((event) => {
        const by = event.created_by && names?.get(event.created_by);
        const people = signUps?.get(event.id);
        return (
          <li key={event.id}>
            <Link href={`/events/${event.id}`} className={cn(ROW, ROW_PRESS)}>
              <span className="min-w-0 flex-1 space-y-1">
                <span className={cn("line-clamp-2 text-pretty", ROW_TITLE)}>{event.title}</span>
                <span className={cn("block", ROW_DETAIL)}>
                  {whenLabel(event, today)}
                  {event.location_name && ` · ${event.location_name}`}
                </span>
                {by && <span className={cn("block", ROW_DETAIL)}>Added by {by}</span>}
                {people && <SignUpLine event={people} />}
                <EventBadges event={event} now={now} />
              </span>
              <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** How full it is, after any payments someone still has to look for. */
function SignUpLine({ event }: { event: SignUpEvent }) {
  const toCheck = toCheckText(event.counts);
  return (
    <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
      {toCheck && <StatusWord tone="review">{toCheck}</StatusWord>}
      <span className="text-sm">{spotsText(event)}</span>
    </span>
  );
}

/**
 * One group of events, each opening its own page. Nothing at all when the
 * group is empty. On a PC the groups flow down two columns.
 */
export function EventSection({
  id,
  title,
  description,
  events,
  names,
  signUps,
  now,
}: {
  id: string;
  title: string;
  description: string;
  events: EventRow[];
  /** Everyone's names by id, for who added each one. */
  names: ReadonlyMap<string, string>;
  signUps?: ReadonlyMap<string, SignUpEvent>;
  now: Date;
}) {
  if (events.length === 0) return null;
  return (
    <section aria-labelledby={`${id}-heading`} className="break-inside-avoid space-y-4 pb-12 last:pb-0">
      <div className="space-y-1">
        <h2 id={`${id}-heading`} className="section-title flex items-baseline gap-2">
          {title}
          <span className="text-base font-normal text-muted-foreground tabular-nums">{events.length}</span>
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <EventRows events={events} names={names} signUps={signUps} now={now} />
    </section>
  );
}
