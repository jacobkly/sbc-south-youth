import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { Badge } from "@/components/portal/ui/badge";
import type { IsoDate } from "@/lib/dates";
import { whenLabel } from "@/lib/portal/events/list";
import { signUpsHref, spotsText, stateOf, type SignUpEvent } from "@/lib/portal/sign-ups/list";
import type { EventBasics } from "@/lib/portal/sign-ups/queries";

const ROW =
  "flex min-w-0 items-center gap-3 p-4 outline-none hover:bg-muted/50 " +
  "focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset";

const LIST = "divide-y overflow-hidden rounded-xl border bg-card";

/** Events that have sign-ups, each opening its list of people. */
export function SignUpEventRows({ events, now, today }: { events: SignUpEvent[]; now: Date; today: IsoDate }) {
  return (
    <ul className={LIST}>
      {events.map((event) => {
        const state = stateOf(event, now);
        return (
          <li key={event.id}>
            <Link href={signUpsHref(event.id)} className={ROW}>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium break-words">{event.title}</p>
                <p className="text-sm text-muted-foreground">{whenLabel(event, today)}</p>
                <p className="text-sm">{spotsText(event)}</p>
                <Badge variant={state.open ? "default" : "secondary"} className="mt-1">
                  {state.text}
                </Badge>
              </div>
              <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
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
    <ul className={LIST}>
      {events.map((event) => (
        <li key={event.id}>
          <Link href={`/sign-ups/${event.id}/settings`} className={ROW}>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="font-medium break-words">{event.title}</p>
              <p className="text-sm text-muted-foreground">
                {whenLabel(event, today)}
                {event.status === "draft" && " · Draft"}
              </p>
            </div>
            <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
