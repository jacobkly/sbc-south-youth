import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClipboardListIcon } from "lucide-react";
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
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Sign-ups</h1>
        <p className="text-muted-foreground">Who&apos;s coming to big events, and who still has to pay.</p>
      </header>

      <div className="grid grid-cols-1 gap-8 @4xl/main:grid-cols-2 @4xl/main:items-start">
        <section aria-labelledby="coming-heading" className="space-y-3">
          <h2 id="coming-heading" className="text-lg font-semibold">
            Coming up
          </h2>
          {coming.length > 0 ? (
            <SignUpEventRows events={coming} now={now} today={today} />
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed p-6 text-center">
              <ClipboardListIcon className="mx-auto size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm text-balance text-muted-foreground">
                No coming event takes sign-ups yet. Pick one to start.
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="others-heading" className="space-y-3">
          <div className="space-y-1">
            <h2 id="others-heading" className="text-lg font-semibold">
              Add sign-ups to an event
            </h2>
            <p className="text-sm text-muted-foreground">
              Set the spots, the last day, and how to pay. It stays off the site until you turn it on.
            </p>
          </div>
          {others.length > 0 ? (
            <OtherEventRows events={others} today={today} />
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed p-6 text-center">
              <p className="text-sm text-balance text-muted-foreground">
                Every coming event has sign-ups. Add a new event first.
              </p>
              <Button asChild variant="outline" className="h-11 px-5">
                <Link href="/events/new">New event</Link>
              </Button>
            </div>
          )}
        </section>

        {past.length > 0 && (
          <section aria-labelledby="past-heading" className="space-y-3">
            <div className="space-y-1">
              <h2 id="past-heading" className="text-lg font-semibold">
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
