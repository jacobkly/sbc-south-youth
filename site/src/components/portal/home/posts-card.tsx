import { Suspense } from "react";
import { LinkRow } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { reportPortalError } from "@/lib/portal/errors";
import { groupEvents } from "@/lib/portal/events/list";
import { loadEvents } from "@/lib/portal/events/queries";
import { eventsText, postsText } from "@/lib/portal/home/site";
import { groupPosts } from "@/lib/portal/posts/list";
import { loadPosts } from "@/lib/portal/posts/queries";

async function PostsNow() {
  const now = new Date();
  let text: string;
  try {
    const { live, scheduled, draft } = groupPosts((await loadPosts(now)).current, now);
    text = postsText({ live: live.length, scheduled: scheduled.length, drafts: draft.length });
  } catch (error) {
    await reportPortalError("Home heads-ups", error);
    text = "Heads-ups couldn't load.";
  }
  return <>{text}</>;
}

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

/** What's on the site and what's still a draft, on a site editor's Home. */
export function HomePosts() {
  return (
    <>
      <li>
        <LinkRow
          href="/posts"
          title="Heads-ups"
          detail={
            <Suspense fallback={<Skeleton className="mt-1 h-4 w-40" />}>
              <PostsNow />
            </Suspense>
          }
        />
      </li>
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
    </>
  );
}
