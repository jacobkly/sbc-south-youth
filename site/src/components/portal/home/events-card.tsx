import { cache, Suspense } from "react";
import { EventRows } from "@/components/portal/events/event-list";
import { LinkRow } from "@/components/portal/rows";
import { SectionLink } from "@/components/portal/section-link";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { reportPortalError } from "@/lib/portal/errors";
import { groupEvents } from "@/lib/portal/events/list";
import { loadEvents } from "@/lib/portal/events/queries";
import { eventsText } from "@/lib/portal/home/site";

/** How many events Home lists on a PC. Events has the rest. */
const SHOWN = 4;

/** Home reads the events once, for the row and the list. Null when they couldn't load. */
const readEvents = cache(async () => {
  const now = new Date();
  try {
    return { now, ...groupEvents((await loadEvents(now)).current, now) };
  } catch (error) {
    await reportPortalError("Home events", error);
    return null;
  }
});

async function EventsNow() {
  const events = await readEvents();
  if (!events) return <>Events couldn&apos;t load.</>;
  return <>{eventsText({ coming: events.coming.length, drafts: events.draft.length })}</>;
}

/** What's coming up and what's still a draft, on a site editor's Home. */
export function HomeEvents() {
  return (
    <li>
      <LinkRow
        href="/events"
        title="Events"
        detail={
          <Suspense fallback={<Skeleton className="mt-1 h-4 w-32" />}>
            <EventsNow />
          </Suspense>
        }
      />
    </li>
  );
}

/** The next few events, where there's room for them. A phone has the Events row instead. */
export async function HomeComing() {
  const events = await readEvents();
  if (!events || events.coming.length === 0) return null;
  return (
    <section aria-labelledby="coming-heading" className="hidden space-y-2 @4xl/main:block">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="coming-heading" className="section-title">
          Coming up
        </h2>
        <SectionLink href="/calendar">Calendar</SectionLink>
      </div>
      <EventRows events={events.coming.slice(0, SHOWN)} now={events.now} />
    </section>
  );
}
