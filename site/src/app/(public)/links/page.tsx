import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/site/logo";
import { everyWeek } from "@/components/site/month-calendar";
import { OutLink } from "@/components/site/out-link";
import { pages } from "@/content/pages";
import { friday } from "@/content/schedule";
import { instagram, site } from "@/content/site";
import { readServerEnv } from "@/lib/env";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata(pages.links);

const linkClasses =
  "flex min-h-16 items-center justify-center rounded-box px-5 text-center font-semibold first:bg-accent first:text-on-accent not-first:ring-1 not-first:ring-line-strong not-first:ring-inset not-first:hover:bg-surface";

/**
 * The link in our Instagram bio. It stands alone, without the site's nav,
 * and it's just big buttons that are easy to hit. Never a chat invite.
 */
export default function LinksPage() {
  const { giveCashtag } = readServerEnv();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-5 py-12 text-center">
      <LogoMark className="h-20" />
      <h1 className="mt-6 text-h2">{site.name}</h1>
      <p className="mt-2 text-muted">{everyWeek(friday)}</p>
      <nav aria-label="Links" className="mt-10 grid w-full gap-3">
        <Link href="/visit" className={linkClasses}>
          Plan a visit
        </Link>
        <Link href="/this-week" className={linkClasses}>
          What’s coming up
        </Link>
        {giveCashtag && (
          <Link href="/give" className={linkClasses}>
            Give
          </Link>
        )}
        <OutLink href={instagram} className={linkClasses}>
          Instagram
        </OutLink>
        <Link href="/" className={linkClasses}>
          The whole site
        </Link>
      </nav>
    </main>
  );
}
