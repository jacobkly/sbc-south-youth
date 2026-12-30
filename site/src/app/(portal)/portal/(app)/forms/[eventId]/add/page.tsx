import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { PersonForm } from "@/components/portal/sign-ups/person-form";
import { ReadOnlyNotice } from "@/components/portal/sign-ups/read-only-notice";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { hasRole } from "@/lib/portal/roles";
import { hasRoom, signUpsHref } from "@/lib/portal/sign-ups/list";
import { personValues } from "@/lib/portal/sign-ups/person";
import { countTaken, loadEventSettings } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = { title: "Add someone" };

export default async function AddPersonPage({ params }: PageProps<"/portal/forms/[eventId]/add">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const found = await loadEventSettings((await params).eventId);
  if (!found) notFound();
  const { event, settings } = found;
  if (!settings) redirect(`/forms/${event.id}/settings`);
  const room = hasRoom(settings, { taken: await countTaken(event.id) });
  const readOnly = readPortalEnv().appEnv === "staging";

  return (
    <NarrowPage className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref={signUpsHref(event.id)} fallbackLabel="Forms" />
        <header className="space-y-1">
          <h1 className="page-title">Add someone</h1>
          <p className="break-words text-muted-foreground">
            {event.title}.{" "}
            {room ? "They get a spot right away." : "Every spot is taken, so they join the waitlist."}
          </p>
        </header>
      </div>

      {readOnly && <ReadOnlyNotice />}
      <PersonForm
        eventId={event.id}
        personId={null}
        initial={personValues(null)}
        asks={settings}
        readOnly={readOnly}
      />
    </NarrowPage>
  );
}
