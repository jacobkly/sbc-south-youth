import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SettingsIcon } from "lucide-react";
import { BackLink } from "@/components/portal/nav/back-link";
import { StatusWord } from "@/components/portal/rows";
import { PeopleList, type ListedPerson } from "@/components/portal/sign-ups/people-list";
import { Button } from "@/components/portal/ui/button";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { when } from "@/lib/portal/posts/list";
import { hasRole } from "@/lib/portal/roles";
import { countStatuses, parseStatus, spotsText, stateOf, type Registration } from "@/lib/portal/sign-ups/list";
import { loadEventSettings, loadPeople } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = { title: "Sign-ups" };

function noteOf(person: Registration, now: Date): string {
  if (person.status === "registered" && person.paid_at) return `Paid ${when(person.paid_at, now)}`;
  if (person.status === "cancelled" && person.cancelled_at) return `Cancelled ${when(person.cancelled_at, now)}`;
  return `Signed up ${when(person.created_at, now)}`;
}

/** Only what the list shows and searches goes to the browser. */
function listed(person: Registration, now: Date): ListedPerson {
  const { id, first_name, last_name, phone, guardian_name, guardian_phone } = person;
  const { status, created_at, paid_at, cancelled_at } = person;
  return {
    id,
    first_name,
    last_name,
    phone,
    guardian_name,
    guardian_phone,
    status,
    created_at,
    paid_at,
    cancelled_at,
    note: noteOf(person, now),
  };
}

export default async function EventSignUpsPage({ params, searchParams }: PageProps<"/portal/sign-ups/[eventId]">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const found = await loadEventSettings((await params).eventId);
  if (!found) notFound();
  const { event, settings } = found;
  // No sign-ups yet, so start with their settings.
  if (!settings) redirect(`/sign-ups/${event.id}/settings`);

  const people = await loadPeople(event.id);
  const now = new Date();
  const summary = { ...event, settings, counts: countStatuses(people) };
  const state = stateOf(summary, now);

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref="/sign-ups" fallbackLabel="Sign-ups" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <h1 className="page-title break-words">{event.title}</h1>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <p>{spotsText(summary)}</p>
              <StatusWord tone={state.open ? "good" : "muted"} className="whitespace-normal">
                {state.text}
              </StatusWord>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link href={`/sign-ups/${event.id}/settings`}>
              <SettingsIcon aria-hidden />
              Sign-up settings
            </Link>
          </Button>
        </div>
      </div>

      <PeopleList
        eventId={event.id}
        people={people.map((person) => listed(person, now))}
        status={parseStatus((await searchParams).status)}
      />
    </div>
  );
}
