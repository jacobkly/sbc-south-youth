import { Suspense } from "react";
import { LinkRow } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { reportPortalError } from "@/lib/portal/errors";
import { groupEvents } from "@/lib/portal/events/list";
import { loadEvents } from "@/lib/portal/events/queries";
import { eventsText } from "@/lib/portal/home/site";

async function EventsNow() {
  const now = new Date();
  let text: string;
  try {
    const { coming, draft } = groupEvents((await loadEvents(now)).current, now);
    text = eventsText({ coming: coming.length, drafts: draft.length });
  } catch (error) {
    await reportPortalError("Home events", error);
    text = "Events couldn't load.";
  }
  return <>{text}</>;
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
