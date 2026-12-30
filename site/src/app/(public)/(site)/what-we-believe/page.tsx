import type { Metadata } from "next";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { beliefs } from "@/content/beliefs";
import { pages } from "@/content/pages";
import { beliefsUrl } from "@/content/site";
import { getPhotos } from "@/lib/content/loaders";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.beliefs);

/** Keeps each verse on one line, so "2 Peter 1:21" never splits after the 2. */
const wholeVerses = (verses: string) =>
  verses
    .split(", ")
    .map((verse) => verse.replaceAll(" ", "\u00a0"))
    .join(", ");

export default async function BeliefsPage() {
  const { spots } = await getPhotos();

  return (
    <>
      <PageHead title={pages.beliefs.heading} photo={spots["sunday-service"]} art="sunday">
        <p>{beliefs.lede}</p>
      </PageHead>
      <PageBody>
        {beliefs.list.map((belief) => (
          <Part key={belief.title} title={belief.title}>
            {belief.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p className="text-small text-muted">{wholeVerses(belief.verses)}</p>
          </Part>
        ))}
        <Part title="Where this comes from">
          <p>{beliefs.credit}</p>
          <TextLink href={beliefsUrl}>Read the church’s page</TextLink>
        </Part>
      </PageBody>
    </>
  );
}
