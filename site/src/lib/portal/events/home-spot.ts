import type { EventRow } from "./list";

/** An event that's out and featured, so it can hold the big spot on Home. */
export type FeaturedEvent = Pick<EventRow, "id" | "title" | "starts_at">;

/**
 * What featuring an event does, under its switch. Home shows the soonest
 * featured event big, so this says who has the spot and who would.
 * `others` leaves this event out. `startsAt` is null until it has a day.
 */
export function homeSpotNote({
  featured,
  startsAt,
  others,
}: {
  featured: boolean;
  startsAt: string | null;
  others: readonly FeaturedEvent[];
}): string {
  const [holder] = [...others].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  if (!holder) return featured ? "It gets the big spot on Home." : "Gives it the big spot on Home, which is open.";
  if (!startsAt) return `The soonest featured event gets the big spot on Home. ${holder.title} has it now.`;

  const sooner = Date.parse(startsAt) < Date.parse(holder.starts_at);
  if (sooner) {
    return featured
      ? `It gets the big spot on Home, ahead of ${holder.title}.`
      : `Gives it the big spot on Home, ahead of ${holder.title}.`;
  }
  return `${holder.title} comes first, so it has the big spot on Home until it's over.`;
}
