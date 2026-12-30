import type { Metadata } from "next";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { pages } from "@/content/pages";
import { privacy } from "@/content/privacy";
import { contactForm, instagram } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.privacy);

// A date-only string, so format it in UTC to keep the day from shifting.
const updated = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(
  new Date(`${privacy.updated}T00:00:00Z`),
);

export default function PrivacyPage() {
  return (
    <>
      <PageHead title={pages.privacy.heading}>
        <p>We only ask for what we need, and we never sell it or use it for ads.</p>
      </PageHead>
      <PageBody ribbon={false}>
        {privacy.forms.map((form) => (
          <Part key={form.name} title={form.name}>
            <p>{form.collects}</p>
            <p>{form.why}</p>
            <p>{form.kept}</p>
          </Part>
        ))}
        <Part title="Spam checks">
          <p>
            Our forms use Cloudflare Turnstile to tell people from bots. It looks at information about your browser, under
            Cloudflare’s own privacy policy.
          </p>
          <p>We don’t store your IP address. We keep a scrambled version of it, only to limit how many forms can be sent at once.</p>
        </Part>
        <Part title="Photos and your choices">
          <p>You can ask us to take a photo down, or to see, fix, or delete anything you’ve sent us.</p>
          <TextLink href={contactForm ? "/contact?topic=photo-removal" : instagram}>
            {contactForm ? "Ask us to remove a photo" : "Message us on Instagram"}
          </TextLink>
        </Part>
        <p className="text-small text-muted">Last updated {updated}.</p>
      </PageBody>
    </>
  );
}
