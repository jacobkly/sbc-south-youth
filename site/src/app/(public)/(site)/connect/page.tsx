import type { Metadata } from "next";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { connect } from "@/content/connect";
import { pages } from "@/content/pages";
import { serveAreas } from "@/content/serve-areas";
import { instagram } from "@/content/site";
import { getPhotos } from "@/lib/content/loaders";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.connect);

export default async function ConnectPage() {
  const { spots } = await getPhotos();

  return (
    <>
      <PageHead title={pages.connect.heading} photo={spots["youth-cafe"]} art="court" />
      <PageBody>
        <Part title="Serve" id="serve">
          <p>{connect.serve}</p>
          <ul className="grid gap-3">
            {serveAreas
              .filter((area) => area.id !== "other")
              .map((area) => (
                <li key={area.id}>
                  <strong className="font-semibold">{area.title}.</strong> {area.body}
                </li>
              ))}
          </ul>
          <TextLink href={instagram}>DM us to start</TextLink>
        </Part>
        <Part title="Bible studies" id="studies">
          <p>{connect.studies}</p>
        </Part>
        <Part title="Group chat" id="join">
          <p>{connect.chat}</p>
        </Part>
      </PageBody>
    </>
  );
}
