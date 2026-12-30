import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "cn";
import { LinkRow, ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import type { IsoDate } from "@/lib/dates";
import { whenLabel } from "@/lib/portal/events/list";
import { signUpsHref, spotsText, stateOf, toCheckText, type SignUpEvent } from "@/lib/portal/sign-ups/list";
import type { EventBasics } from "@/lib/portal/sign-ups/queries";

/** Events that have sign-ups, each opening its list of people. */
export function SignUpEventRows({ events, now, today }: { events: SignUpEvent[]; now: Date; today: IsoDate }) {
  return (
    <ul>
      {events.map((event) => {
        const state = stateOf(event, now);
        const toCheck = toCheckText(event.counts);
        return (
          <li key={event.id}>
            <Link href={signUpsHref(event.id)} className={cn(ROW, ROW_PRESS)}>
              <span className="min-w-0 flex-1 space-y-1">
                <span className={cn("block break-words", ROW_TITLE)}>{event.title}</span>
                <span className={cn("block", ROW_DETAIL)}>{whenLabel(event, today)}</span>
                <span className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                  {toCheck && <StatusWord tone="review">{toCheck}</StatusWord>}
                  <span className="text-sm">{spotsText(event)}</span>
                  <StatusWord tone={state.open ? "good" : "muted"} className="whitespace-normal">
                    {state.text}
                  </StatusWord>
                </span>
              </span>
              <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Coming events without sign-ups, each opening the form that starts them. */
export function OtherEventRows({ events, today }: { events: EventBasics[]; today: IsoDate }) {
  return (
    <ul>
      {events.map((event) => (
        <li key={event.id}>
          <LinkRow
            href={`/forms/${event.id}/settings`}
            title={event.title}
            detail={`${whenLabel(event, today)}${event.status === "draft" ? " · Draft" : ""}`}
          />
        </li>
      ))}
    </ul>
  );
}
