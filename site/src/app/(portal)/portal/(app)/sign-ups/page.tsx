import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { OtherEventRows, SignUpEventRows } from "@/components/portal/sign-ups/event-rows";
import { Button } from "@/components/portal/ui/button";
import { todayInLA } from "@/lib/dates";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { hasRole } from "@/lib/portal/roles";
import { sortEvents } from "@/lib/portal/sign-ups/list";
import { loadComingEvents, loadSignUpEvents } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = { title: "Sign-ups" };

export default async function SignUpsPage() {
  // Sign-ups hold phone numbers of students and parents, so only owners see
  // them. RLS keeps everyone else's reads empty too.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();

  const now = new Date();
  const today = todayInLA(now);
  const [events, upcoming] = await Promise.all([loadSignUpEvents(), loadComingEvents(now)]);
  const { coming, past } = sortEvents(events, now);
  const others = upcoming.filter((event) => !events.some(({ id }) => id === event.id));

  return (
    <div className="space-y-12">
      <SectionHeading quiet />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16 @4xl/main:grid-rows-[auto_1fr]">
        <section aria-labelledby="coming-heading" className="space-y-4">
          <div className="space-y-1">
            <h2 id="coming-heading" className="section-title">
              Coming up
            </h2>
            <p className="text-sm text-muted-foreground">Who&apos;s coming to big events, and who still has to pay.</p>
          </div>
          {coming.length > 0 ? (
            <SignUpEventRows events={coming} now={now} today={today} />
          ) : (
            <p className="max-w-prose py-4 text-muted-foreground">
              No coming event takes sign-ups yet. Pick one to start.
            </p>
          )}
        </section>

        <section
          aria-labelledby="others-heading"
          className="space-y-4 @4xl/main:col-start-2 @4xl/main:row-span-2 @4xl/main:row-start-1"
        >
          <div className="space-y-1">
            <h2 id="others-heading" className="section-title">
              Add sign-ups to an event
            </h2>
            <p className="text-sm text-muted-foreground">
              Set the spots, the last day, and how to pay. It stays off the site until you turn it on.
            </p>
          </div>
          {others.length > 0 ? (
            <OtherEventRows events={others} today={today} />
          ) : (
            <div className="space-y-4 py-4">
              <p className="max-w-prose text-muted-foreground">
                Every coming event has sign-ups. Add a new event first.
              </p>
              <Button asChild variant="outline">
                <Link href="/events/new">New event</Link>
              </Button>
            </div>
          )}
        </section>

        {past.length > 0 && (
          <section aria-labelledby="past-heading" className="space-y-4">
            <div className="space-y-1">
              <h2 id="past-heading" className="section-title">
                Past
              </h2>
              <p className="text-sm text-muted-foreground">People&apos;s answers are deleted 60 days after the event.</p>
            </div>
            <SignUpEventRows events={past} now={now} today={today} />
          </section>
        )}
      </div>
    </div>
  );
}
