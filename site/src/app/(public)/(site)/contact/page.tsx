import type { Metadata } from "next";
import { buttonClasses } from "@/components/button";
import { ContactForm } from "@/components/forms/contact-form";
import { OutLink } from "@/components/site/out-link";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { TextLink } from "@/components/site/text-link";
import { pages } from "@/content/pages";
import { contactForm, instagram } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.contact);

export default function ContactPage() {
  return (
    <>
      <PageHead title={pages.contact.heading} />
      <PageBody ribbon={false}>
        <Part title="Instagram">
          <p>The fastest way to reach us.</p>
          <OutLink href={instagram} className={buttonClasses()}>
            Message us on Instagram
          </OutLink>
        </Part>
        <Part title="In person">
          <p>Come on a Friday and ask for a leader. Anyone can point you to one.</p>
          <TextLink href="/visit">Plan a visit</TextLink>
        </Part>
        {contactForm && (
          <Part title="Or write to us here">
            <ContactForm />
          </Part>
        )}
      </PageBody>
    </>
  );
}
