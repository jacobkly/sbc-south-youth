import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { ButtonLink } from "@/components/button";
import { DirectionsLink } from "@/components/site/directions-link";
import { MonthCalendar, everyWeek } from "@/components/site/month-calendar";
import { Notice } from "@/components/site/notice";
import { Photo } from "@/components/site/photo";
import { Band, BigMark, Turn } from "@/components/site/ribbon";
import { TextLink } from "@/components/site/text-link";
import { home } from "@/content/home";
import { pages } from "@/content/pages";
import { friday, sunday } from "@/content/schedule";
import { signUps as signUpCopy } from "@/content/sign-ups";
import { formatAddress, site } from "@/content/site";
import { getAnnouncements, getEvents, getPhotos, getSignUps } from "@/lib/content/loaders";
import { todayInLA } from "@/lib/dates";
import { featuredItems, itemDateLabel, liveAnnouncements } from "@/lib/feed";
import { formatClock } from "@/lib/schedule";
import { signUpFacts, signUpPath } from "@/lib/sign-ups/sign-ups";
import s from "./home.module.css";

// The title, description, and link preview come from the root layout.
export const metadata: Metadata = { alternates: { canonical: "/" } };

/** One ribbon runs down the whole page, so each section carries its own stretch of it. */
export default async function HomePage() {
  const { spots } = await getPhotos();

  return (
    <>
      <section className={s.hero} aria-labelledby="home-title">
        <Photo photo={spots["home-hero"]} art="room" eager className={s.heroPhoto} />
        <BigMark className={s.mark} />
        <Band at="first" className={s.heroBand} />
        <h1 id="home-title">{home.hero.title}</h1>
        <div className={s.heroGo}>
          <ButtonLink href="/visit">Plan a visit</ButtonLink>
          <p>Youth, {everyWeek(friday)}</p>
        </div>
      </section>

      <section className={s.friday}>
        <Band at="first" />
        <h2>{home.friday.title}</h2>
        <p>{home.friday.who}</p>
      </section>

      <section className={s.sunday}>
        <Turn to="sunday" className={s.toSunday} />
        <Photo
          photo={spots["sunday-service"]}
          art="sunday"
          sizes="(min-width: 768px) 62vw, 100vw"
          className={s.sundayPhoto}
        />
        <div className={s.sundayText}>
          <Band at="second" className={s.onlyPhone} />
          <h2>Church, {everyWeek(sunday)}</h2>
          <p>
            {home.sunday.who} There’s a Slavic service at {formatClock(sunday.slavicStartTime)} too.
          </p>
          <address>
            {site.address.street}
            <br />
            {site.address.city}, {site.address.region} {site.address.postalCode}
          </address>
          <DirectionsLink address={formatAddress()} />
        </div>
      </section>

      <section className={s.dates} aria-label="Dates">
        <Band at="second" />
        <News />
        <MonthCalendar />
      </section>

      <BigEvent />

      <section className={s.believe}>
        <Band at="third" />
        <h2>{home.believe.title}</h2>
        <p>{home.believe.body}</p>
        <TextLink href={pages.beliefs.path}>What we believe</TextLink>
      </section>

      <section className={s.end} aria-hidden="true">
        <Photo photo={spots["home-end"]} art="court" className={s.fill} />
        <Band at="third" className={s.band} />
        <Turn to="end" className={s.atBottom} />
      </section>
    </>
  );
}

/** The two heads-ups that matter most right now, if there are any. */
async function News() {
  "use cache";
  cacheLife("feed");

  const news = liveAnnouncements(await getAnnouncements(), new Date()).slice(0, 2);
  if (news.length === 0) return null;
  return (
    <div className={s.news}>
      {news.map((post) => (
        <Notice key={post.id} post={post} />
      ))}
    </div>
  );
}

/** The next event featured in the portal, like winter camp, or room for the ribbon to cross. */
async function BigEvent() {
  "use cache";
  cacheLife("feed");

  const now = new Date();
  const [events, allSignUps] = await Promise.all([getEvents(), getSignUps()]);
  const event = featuredItems(events, now)[0];
  if (!event) {
    return (
      <div className={s.noEvent} aria-hidden="true">
        <Band at="second" className={s.band} />
        <Turn to="event" className={s.atBottom} />
      </div>
    );
  }

  // A one-off event's key is its id.
  const signUps = allSignUps[event.key];
  const open = signUps?.state === "open";
  const facts = [event.locationName, event.costNote, ...(open ? signUpFacts(signUps) : [])].filter(Boolean);
  return (
    <section className={s.bigEvent}>
      <Photo photo={event.photo} art="camp" className={s.fill} />
      <Band at="second" className={s.band} />
      <Turn to="event" className={s.atBottom} />
      <h2>{event.title}</h2>
      <p className={s.when}>{itemDateLabel(event, todayInLA(now))}</p>
      <ul>
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <div className={s.go}>
        {open && <ButtonLink href={signUpPath(event.slug)}>{signUpCopy.button}</ButtonLink>}
        <ButtonLink href={`/events/${event.slug}`} variant={open ? "secondary" : undefined}>
          See the details
        </ButtonLink>
      </div>
    </section>
  );
}
