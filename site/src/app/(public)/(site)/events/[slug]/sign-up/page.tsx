import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/button";
import { SignUpForm } from "@/components/forms/sign-up-form";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { signUps } from "@/content/sign-ups";
import { getEventSlugs } from "@/lib/content/loaders";
import { eventView } from "@/lib/event-view";
import { pageMetadata } from "@/lib/metadata";
import { signUpFacts, signUpPath } from "@/lib/sign-ups/sign-ups";

export async function generateStaticParams() {
  return (await getEventSlugs()).map((slug) => ({ slug }));
}

/** Like the event's own page, it blocks so an event without sign-ups gets a real 404. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/events/[slug]/sign-up">): Promise<Metadata> {
  const { slug } = await params;
  const view = await eventView(slug);
  if (!view?.signUps) return { title: "Page not found" };
  return pageMetadata({
    title: `Sign up for ${view.title}`,
    description: [view.date, view.locationName, view.costNote, ...signUpFacts(view.signUps)].filter(Boolean).join(" · "),
    path: signUpPath(slug),
  });
}

export default async function SignUpPage({ params }: PageProps<"/events/[slug]/sign-up">) {
  const { slug } = await params;
  const view = await eventView(slug);
  if (!view?.id || !view.signUps) notFound();
  const { state, minAge, price, asks } = view.signUps;

  return (
    <>
      <PageHead title={view.title} photo={view.photo} art={view.featured ? "camp" : "room"}>
        <p className="font-semibold">{view.date}</p>
        <ul className="flex flex-col gap-x-6 sm:flex-row sm:flex-wrap">
          {[view.locationName, view.costNote, ...signUpFacts(view.signUps)].filter(Boolean).map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </PageHead>
      <PageBody ribbon={false}>
        {state !== "closed" ? (
          <>
            {state === "full" && (
              <Part title={signUps.full}>
                <p>{signUps.fullHow}</p>
              </Part>
            )}
            <SignUpForm eventId={view.id} minAge={minAge} price={price} asks={asks} full={state === "full"} />
          </>
        ) : (
          <Part title={signUps.closed}>
            <ButtonLink href={`/events/${slug}`}>See the details</ButtonLink>
          </Part>
        )}
      </PageBody>
    </>
  );
}
