import Link from "next/link";
import type { IsoDate } from "@/lib/dates";
import { type FeedItem, itemWhenLabel } from "@/lib/feed";
import type { SignUps } from "@/lib/sign-ups/sign-ups";
import { Photo } from "./photo";
import { SignUpLink } from "./sign-up-link";

/**
 * One event in a list: a small photo, its name, when, and where, and a
 * button when people need to sign up. The browser hides it once it's over.
 */
export function EventRow({ item, signUps, today }: { item: FeedItem; signUps?: SignUps; today: IsoDate }) {
  return (
    <li data-item data-until={Date.parse(item.endsAt)} suppressHydrationWarning>
      <Link
        href={`/events/${item.slug}`}
        className="group grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-6"
      >
        <Photo
          photo={item.photo}
          art={item.featured ? "camp" : "room"}
          sizes="8rem"
          className="aspect-square w-full self-start rounded-box"
        />
        <span className="block min-w-0">
          <span className="block font-display text-h3 wrap-break-word group-hover:text-accent">{item.title}</span>
          <span className="mt-1.5 block">{itemWhenLabel(item, today)}</span>
          {item.locationName && <span className="block text-muted">{item.locationName}</span>}
        </span>
      </Link>
      <SignUpLink event={item} signUps={signUps} className="mt-4 ml-28 sm:ml-38" />
    </li>
  );
}
