import { ButtonLink } from "@/components/button";
import { signUps } from "@/content/sign-ups";
import type { FeedItem } from "@/lib/feed";
import { signUpPath, type SignUps } from "@/lib/sign-ups/sign-ups";

/** The button to an event's sign-up, or to its waitlist once it's full. Nothing once sign-ups close. */
export function SignUpLink({
  event,
  signUps: takes,
  className,
}: {
  event: Pick<FeedItem, "slug" | "title">;
  signUps?: SignUps;
  className?: string;
}) {
  if (!takes || takes.state === "closed") return null;
  const label = signUps.button[takes.state];
  // A list can hold several of these, so a screen reader hears which event each is for.
  return (
    <ButtonLink href={signUpPath(event.slug)} aria-label={`${label} for ${event.title}`} className={className}>
      {label}
    </ButtonLink>
  );
}
