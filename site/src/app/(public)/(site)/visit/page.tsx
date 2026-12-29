import type { Metadata } from "next";
import { DirectionsLink } from "@/components/site/directions-link";
import { everyWeek } from "@/components/site/month-calendar";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { pages } from "@/content/pages";
import { friday } from "@/content/schedule";
import { formatAddress, instagram, site } from "@/content/site";
import { visit } from "@/content/visit";
import { getPhotos } from "@/lib/content/loaders";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.visit);

export default async function VisitPage() {
  const { spots } = await getPhotos();

  return (
    <>
      <PageHead title={pages.visit.heading} photo={spots["weekly-youth"]} art="court">
        <p>{everyWeek(friday)}, for high school and college age.</p>
      </PageHead>

      <PageBody>
        <Part title="Getting here">
          <p>
            {site.campus}
            <br />
            {formatAddress()}
          </p>
          <p>{visit.gettingHere}</p>
          <DirectionsLink address={formatAddress()} />
        </Part>

        <Part title="What happens">
          <ol className="grid gap-5">
            {visit.night.map((step) => (
              <li key={step.title}>
                <h3 className="text-h3">{step.title}</h3>
                <p className="mt-1 text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </Part>

        <Part title="New here?">
          <p>{visit.meetALeader}</p>
          <TextLink href={instagram}>Tell us you’re coming on Instagram</TextLink>
        </Part>

        <Part title="Questions">
          <dl className="grid gap-5">
            {visit.faq.map((item) => (
              <div key={item.question}>
                <dt className="font-semibold">{item.question}</dt>
                <dd className="mt-1 text-muted">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </Part>
      </PageBody>
    </>
  );
}
