import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TriangleAlertIcon } from "lucide-react";
import { MonthCalendar } from "@/components/portal/calendar/month-calendar";
import { EventSection } from "@/components/portal/events/event-list";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { loadPeopleNames } from "@/lib/portal/activity/queries";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { calendarEvents, monthStart } from "@/lib/portal/calendar/nights";
import { loadNightsOff } from "@/lib/portal/calendar/queries";
import { groupEvents } from "@/lib/portal/events/list";
import { loadEvents, PAST_LIMIT } from "@/lib/portal/events/queries";
import { hasRole } from "@/lib/portal/roles";
import { loadSignUpEvents } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = {
  title: "Events",
};

/** The calendar with the picked days beside it, and every event below. */
export default async function EventsPage() {
  // Site editors and owners. RLS keeps everyone else from reading events anyway.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();

  const now = new Date();
  const today = todayInLA(now);
  const [{ current, past }, off, names, signUpEvents] = await Promise.all([
    loadEvents(now),
    // From the first of the month, since its earlier days show too.
    loadNightsOff(monthStart(today)),
    loadPeopleNames(),
    // Who signed up is only for owners.
    hasRole(me.roles, "owner") ? loadSignUpEvents() : [],
  ]);
  const events = [...current, ...past];
  const groups = groupEvents(events, now);
  const signUps = new Map(signUpEvents.map((event) => [event.id, event]));
  // Staging shares production's data, so it doesn't change the calendar.
  const readOnly = readPortalEnv().appEnv === "staging";

  return (
    <div className="space-y-12">
      <div className="space-y-6">
        <SectionHeading quiet />
        {readOnly && (
          <Alert>
            <TriangleAlertIcon />
            <AlertDescription>
              This is the staging copy of the portal, so it can&apos;t change the calendar.
            </AlertDescription>
          </Alert>
        )}
        <MonthCalendar events={calendarEvents(events, today)} off={off} today={today} readOnly={readOnly} />
      </div>

      {/* On a PC the groups flow down two columns that the browser balances by height. */}
      <div className="@4xl/main:columns-2 @4xl/main:gap-16">
        <EventSection
          id="coming"
          title="Coming up"
          description="On the site and in calendars, soonest first. Cancelled ones keep their page with a banner."
          events={groups.coming}
          names={names}
          signUps={signUps}
          now={now}
        />
        <EventSection
          id="drafts"
          title="Drafts"
          description="Only leaders see these until they're published."
          events={groups.draft}
          names={names}
          signUps={signUps}
          now={now}
        />
        <EventSection
          id="past"
          title="Past"
          description={`The last ${PAST_LIMIT}. Open one to make a new one like it.`}
          events={groups.past}
          names={names}
          signUps={signUps}
          now={now}
        />
      </div>
    </div>
  );
}
