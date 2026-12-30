import Link from "next/link";
import { ArrowRightIcon, ClipboardListIcon } from "lucide-react";
import { Button } from "@/components/portal/ui/button";
import { reportPortalError } from "@/lib/portal/errors";
import { signUpsHref, sortEvents, spotsText, type SignUpEvent } from "@/lib/portal/sign-ups/list";
import { loadSignUpEvents } from "@/lib/portal/sign-ups/queries";

/** Each coming event's sign-ups on an owner's Dashboard. Shows nothing when no coming event takes them. */
export async function HomeSignUps() {
  let events: SignUpEvent[];
  try {
    events = sortEvents(await loadSignUpEvents(), new Date()).coming;
  } catch (error) {
    // The Sign-ups screen says so itself.
    await reportPortalError("Home sign-ups", error);
    return null;
  }

  return events.map((event) => (
    <section
      key={event.id}
      aria-labelledby={`sign-ups-${event.id}`}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted" aria-hidden>
        <ClipboardListIcon className="size-5 text-muted-foreground" />
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <h2 id={`sign-ups-${event.id}`} className="font-semibold break-words">
          {event.title} sign-ups
        </h2>
        <p className="text-sm text-muted-foreground">{spotsText(event)}</p>
      </div>
      <Button asChild variant="outline" className="h-11 px-5">
        <Link href={signUpsHref(event.id)}>
          Open sign-ups
          <ArrowRightIcon aria-hidden />
        </Link>
      </Button>
    </section>
  ));
}
