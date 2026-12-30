import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TriangleAlertIcon } from "lucide-react";
import { NightList } from "@/components/portal/calendar/night-list";
import { EventKinds } from "@/components/portal/events/event-kinds";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { comingMonths } from "@/lib/portal/calendar/nights";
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
  const [off, { current }] = await Promise.all([loadNightsOff(todayInLA(now)), loadEvents(now)]);
  // Staging shares production's data, so it doesn't change the calendar.
  const readOnly = readPortalEnv().appEnv === "staging";

  return (
    <div className="space-y-8">
      <SectionHeading quiet />

      <div className="space-y-2">
        <EventKinds current="/calendar" />
        <p className="text-sm text-muted-foreground">Turn off a Friday with no youth. The site’s calendar shows it right away.</p>
      </div>

      {readOnly && (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>This is the staging copy of the portal, so it can&apos;t change the calendar.</AlertDescription>
        </Alert>
      )}
      <NightList months={comingMonths({ off, events: current, now })} readOnly={readOnly} />
    </div>
  );
}
