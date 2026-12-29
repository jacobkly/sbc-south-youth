import Link from "next/link";
import type { IsoDate } from "@/lib/dates";
import { type FeedItem, itemDateLabel, itemTimeLabel } from "@/lib/feed";

/** One event in a list: its name, when, and where. The browser hides it once it's over. */
export function EventRow({ item, today }: { item: FeedItem; today: IsoDate }) {
  return (
    <li data-item data-until={Date.parse(item.endsAt)} suppressHydrationWarning>
      <Link href={`/events/${item.slug}`} className="group block">
        <span className="block font-display text-h3 group-hover:text-accent">{item.title}</span>
        <span className="mt-1.5 block">
          {itemDateLabel(item, today)}, {itemTimeLabel(item)}
        </span>
        {item.locationName && <span className="block text-muted">{item.locationName}</span>}
      </Link>
    </li>
  );
}
