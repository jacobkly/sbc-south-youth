import type { Metadata } from "next";
import { everyWeek } from "@/components/site/month-calendar";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { about } from "@/content/about";
import { pages } from "@/content/pages";
import { friday, sunday } from "@/content/schedule";
import { beliefsUrl } from "@/content/site";
import { getPhotos } from "@/lib/content/loaders";
import { pageMetadata } from "@/lib/metadata";
import { formatClock } from "@/lib/schedule";

export const metadata: Metadata = pageMetadata(pages.about);

export default async function AboutPage() {
  const { spots } = await getPhotos();

  return (
    <>
      <PageHead title={pages.about.heading} photo={spots["about-top"]} art="room" />
      <PageBody>
        <Part title="What we believe">
          {about.believe.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <TextLink href={beliefsUrl}>Read all of it</TextLink>
        </Part>
        <Part title="Fridays">
          <p className="font-semibold">{everyWeek(friday)}</p>
          <p>{about.fridays}</p>
          <TextLink href="/visit">Plan a visit</TextLink>
        </Part>
        <Part title="Sundays">
          <p className="font-semibold">{everyWeek(sunday)}</p>
          <p>
            {about.sundays} There’s a Slavic service at {formatClock(sunday.slavicStartTime)} too.
          </p>
        </Part>
        <Part title="Leaders">
          <p>{about.leaders}</p>
        </Part>
        <Part title="The cafe">
          <p>{about.cafe}</p>
        </Part>
      </PageBody>
    </>
  );
}
