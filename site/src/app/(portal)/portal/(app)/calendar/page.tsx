import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TriangleAlertIcon } from "lucide-react";
import { MonthCalendar } from "@/components/portal/calendar/month-calendar";
import { EventKinds } from "@/components/portal/events/event-kinds";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { calendarEvents, monthStart } from "@/lib/portal/calendar/nights";
import { loadNightsOff } from "@/lib/portal/calendar/queries";
import { loadEvents } from "@/lib/portal/events/queries";
import { hasRole } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Calendar",
};

export default async function CalendarPage() {
  // Site editors and owners. RLS keeps everyone else from reading it anyway.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "site_editor")) notFound();

  const now = new Date();
  const today = todayInLA(now);
  // From the first of the month, since its earlier days show too.
  const [off, { current, past }] = await Promise.all([loadNightsOff(monthStart(today)), loadEvents(now)]);
  // Staging shares production's data, so it doesn't change the calendar.
  const readOnly = readPortalEnv().appEnv === "staging";

  return (
    <div className="space-y-8">
      <SectionHeading quiet />

      <div className="space-y-2">
        <EventKinds current="/calendar" />
        <p className="text-sm text-muted-foreground">Pick a day, or a first and last day.</p>
      </div>

      {readOnly && (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>This is the staging copy of the portal, so it can&apos;t change the calendar.</AlertDescription>
        </Alert>
      )}
      <MonthCalendar events={calendarEvents([...current, ...past], today)} off={off} today={today} readOnly={readOnly} />
    </div>
  );
}
