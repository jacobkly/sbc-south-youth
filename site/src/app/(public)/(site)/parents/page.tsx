import type { Metadata } from "next";
import { DirectionsLink } from "@/components/site/directions-link";
import { everyWeek } from "@/components/site/month-calendar";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { pages } from "@/content/pages";
import { parents } from "@/content/parents";
import { friday } from "@/content/schedule";
import { contactForm, formatAddress, instagram, site } from "@/content/site";
import { getPhotos } from "@/lib/content/loaders";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.parents);

export default async function ParentsPage() {
  const { spots } = await getPhotos();

  return (
    <>
      <PageHead title={pages.parents.heading} photo={spots["parents-photos"]} art="sunday">
        <p>
          Youth is {everyWeek(friday)}, at {site.campus}.
        </p>
      </PageHead>
      <PageBody>
        <Part title="Drop-off and pick-up">
          {parents.pickUp.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <DirectionsLink address={formatAddress()} />
        </Part>
        <Part title="Who leads">
          {parents.leaders.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Part>
        <Part title="How you’ll hear from us">
          <p>{parents.news}</p>
          <TextLink href="/this-week">See what’s coming up</TextLink>
        </Part>
        <Part title="Photos">
          <p>{parents.photos}</p>
        </Part>
        <Part title="Ask us anything">
          <p>{parents.questions}</p>
          <TextLink href={contactForm ? "/contact?topic=parent" : instagram}>
            {contactForm ? "Send a message" : "Message us on Instagram"}
          </TextLink>
        </Part>
      </PageBody>
    </>
  );
}
