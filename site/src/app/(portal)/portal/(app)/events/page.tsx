import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/portal/empty-state";
import { EventKinds } from "@/components/portal/events/event-kinds";
import { EventSection } from "@/components/portal/events/event-list";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Button } from "@/components/portal/ui/button";
import { loadPeopleNames } from "@/lib/portal/activity/queries";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { groupEvents } from "@/lib/portal/events/list";
import { loadEvents, PAST_LIMIT } from "@/lib/portal/events/queries";
import { hasRole } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Events",
};

export default async function EventsPage() {
  // Site editors and owners. RLS keeps everyone else from reading events anyway.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();

  const now = new Date();
  const [{ current, past }, names] = await Promise.all([loadEvents(now), loadPeopleNames()]);
  const groups = groupEvents([...current, ...past], now);

  return (
    <div className="space-y-8">
      <SectionHeading quiet />

      <EventKinds current="/events" />

      {/* On a PC the groups flow down two columns that the browser balances by height. */}
      <div className="@4xl/main:columns-2 @4xl/main:gap-16">
        {current.length === 0 && (
          <EmptyState
            className="break-inside-avoid pt-0 pb-12"
            id="empty-heading"
            title="Nothing coming up"
            text="Add a retreat, a game night, or anything past the usual weekly nights. It gets its own page, shows on Events, and lands in calendars that subscribe."
          >
            <Button asChild>
              <Link href="/events/new">Add an event</Link>
            </Button>
          </EmptyState>
        )}
        <EventSection
          id="coming"
          title="Coming up"
          description="On Events and in calendars, soonest first. Cancelled ones keep their page with a banner."
          events={groups.coming}
          names={names}
          now={now}
        />
        <EventSection
          id="drafts"
          title="Drafts"
          description="Only leaders see these until they're published."
          events={groups.draft}
          names={names}
          now={now}
        />
        <EventSection
          id="past"
          title="Past"
          description={`The last ${PAST_LIMIT}. Open one to make a new one like it.`}
          events={groups.past}
          names={names}
          now={now}
        />
      </div>
    </div>
  );
}
