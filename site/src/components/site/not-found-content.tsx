import { ButtonLink } from "@/components/button";
import { PageBody, PageHead } from "./page-parts";
import { TextLink } from "./text-link";

/** The "Page not found" body, with links to where most people are headed. */
export function NotFoundContent() {
  return (
    <>
      <PageHead title="Page not found">
        <p>It moved, or it was never here.</p>
      </PageHead>
      <PageBody ribbon={false}>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <ButtonLink href="/">Go home</ButtonLink>
          <TextLink href="/this-week">See what’s coming up</TextLink>
        </div>
      </PageBody>
    </>
  );
}
