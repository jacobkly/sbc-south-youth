import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlusIcon, TriangleAlertIcon } from "lucide-react";
import { NightList } from "@/components/portal/calendar/night-list";
import { PostKinds } from "@/components/portal/posts/post-kinds";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { Button } from "@/components/portal/ui/button";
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
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
          <p className="text-muted-foreground">Turn off a Friday with no youth. The site’s calendar shows it right away.</p>
        </div>
        <Button asChild className="h-11 shrink-0 px-5">
          <Link href="/events/new">
            <PlusIcon aria-hidden />
            Event
          </Link>
        </Button>
      </header>

      <PostKinds current="/calendar" />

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
