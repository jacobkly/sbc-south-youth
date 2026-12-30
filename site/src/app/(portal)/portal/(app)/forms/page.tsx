import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { SignUpEventRows } from "@/components/portal/sign-ups/event-rows";
import { todayInLA } from "@/lib/dates";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { hasRole } from "@/lib/portal/roles";
import { sortEvents } from "@/lib/portal/sign-ups/list";
import { loadSignUpEvents } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = { title: "Forms" };

export default async function SignUpsPage() {
  // Sign-ups hold phone numbers of students and parents, so only owners see
  // them. RLS keeps everyone else's reads empty too.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();

  const now = new Date();
  const today = todayInLA(now);
  const { coming, past } = sortEvents(await loadSignUpEvents(), now);

  return (
    <div className="space-y-12">
      <SectionHeading quiet />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16">
        <section aria-labelledby="coming-heading" className="space-y-4">
          <div className="space-y-1">
            <h2 id="coming-heading" className="section-title">
              Coming up
            </h2>
            <p className="text-sm text-muted-foreground">Who&apos;s coming, whose payment to check, and who still owes.</p>
          </div>
          {coming.length > 0 ? (
            <SignUpEventRows events={coming} now={now} today={today} />
          ) : (
            <p className="max-w-prose py-4 text-muted-foreground">
              No coming event takes sign-ups. To start, open one in{" "}
              <Link href="/events" className="font-medium text-foreground underline underline-offset-4">
                Events
              </Link>{" "}
              and turn on “People need to sign up”.
            </p>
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
