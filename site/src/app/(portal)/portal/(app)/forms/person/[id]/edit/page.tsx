import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { PersonForm } from "@/components/portal/sign-ups/person-form";
import { ReadOnlyNotice } from "@/components/portal/sign-ups/read-only-notice";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { hasRole } from "@/lib/portal/roles";
import { fullName, personHref } from "@/lib/portal/sign-ups/list";
import { personValues } from "@/lib/portal/sign-ups/person";
import { loadEventSettings, loadPerson } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = { title: "Edit answers" };

export default async function EditPersonPage({ params }: PageProps<"/portal/forms/person/[id]/edit">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const person = await loadPerson((await params).id);
  if (!person) notFound();
  const found = await loadEventSettings(person.event_id);
  if (!found?.settings) notFound();
  const readOnly = readPortalEnv().appEnv === "staging";

  return (
    <NarrowPage className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref={personHref(person.id)} fallbackLabel="Sign-up" />
        <header className="space-y-1">
          <h1 className="page-title">Edit answers</h1>
          <p className="break-words text-muted-foreground">
            {fullName(person)}, {found.event.title}
          </p>
        </header>
      </div>

      {readOnly && <ReadOnlyNotice />}
      <PersonForm
        eventId={person.event_id}
        personId={person.id}
        initial={personValues(person)}
        asks={found.settings}
        readOnly={readOnly}
      />
    </NarrowPage>
  );
}
