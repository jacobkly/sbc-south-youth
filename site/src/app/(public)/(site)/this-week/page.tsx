import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { InlineScript } from "@/components/inline-script";
import { EventRow } from "@/components/site/event-row";
import { FeedGuard } from "@/components/site/feed-guard";
import { MonthCalendar } from "@/components/site/month-calendar";
import { Notice } from "@/components/site/notice";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { SubscribeLinks } from "@/components/site/subscribe-links";
import { pages } from "@/content/pages";
import { getAnnouncements, getEvents, getPhotos, getSignUps } from "@/lib/content/loaders";
import { todayInLA } from "@/lib/dates";
import { EVENT_DAYS, liveAnnouncements, upcomingItems } from "@/lib/feed";
import { FEED_ID, inlineCall, refreshFeed } from "@/lib/feed-dom";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.thisWeek);

export default async function EventsPage() {
  const { spots } = await getPhotos();

  return (
    <>
      <PageHead title={pages.thisWeek.heading} photo={spots["events-top"]} art="camp" />
      <PageBody>
        <Feed />
        <MonthCalendar />
        <Part title="On your phone">
          <p>Add our calendar once, and new events show up on their own.</p>
          <SubscribeLinks />
        </Part>
      </PageBody>
    </>
  );
}

/**
 * Heads-ups and events, rendered ahead of time and refreshed every few
 * minutes. The browser hides anything that ends between refreshes, so the
 * page never waits on the server.
 */
async function Feed() {
  "use cache";
  cacheLife("feed");

  const now = new Date();
  const [events, announcements, signUps] = await Promise.all([getEvents(), getAnnouncements(), getSignUps()]);
  const posts = liveAnnouncements(announcements, now);
  const items = upcomingItems({ gatherings: [], events, now, days: EVENT_DAYS });

  return (
    <div id={FEED_ID} className="contents">
      {posts.length > 0 && (
        <div data-box suppressHydrationWarning>
          <Part title="Heads up">
            <ul className="grid gap-8">
              {posts.map((post) => (
                <li key={post.id} data-item data-until={Date.parse(post.expiresAt)} suppressHydrationWarning>
                  <Notice post={post} />
                </li>
              ))}
            </ul>
          </Part>
        </div>
      )}

      <div data-scope>
        <Part title="Events">
          <ol className="grid w-full gap-9">
            {items.map((item) => (
              <EventRow key={item.key} item={item} signUps={signUps[item.key]} today={todayInLA(now)} />
            ))}
          </ol>
          <p data-empty hidden={items.length > 0} suppressHydrationWarning>
            Nothing extra right now. See you Friday.
          </p>
        </Part>
      </div>

      <InlineScript html={inlineCall(refreshFeed)} />
      <FeedGuard />
    </div>
  );
}
