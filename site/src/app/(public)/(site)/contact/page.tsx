import type { Metadata } from "next";
import { buttonClasses } from "@/components/button";
import { ContactForm } from "@/components/forms/contact-form";
import { PageBody, PageHead, Part } from "@/components/site/page-parts";
import { pages } from "@/content/pages";
import { instagram } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.contact);

export default function ContactPage() {
  return (
    <>
      <PageHead title={pages.contact.heading} />
      <PageBody ribbon={false}>
        <Part title="Instagram">
          <p>The fastest way to reach us.</p>
          <a href={instagram} className={buttonClasses()}>
            Message us on Instagram
          </a>
        </Part>
        <Part title="Or write to us here">
          <ContactForm />
        </Part>
      </PageBody>
    </>
  );
}
