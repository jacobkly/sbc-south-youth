import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PencilIcon, PrinterIcon, UserPlusIcon } from "lucide-react";
import { BackLink } from "@/components/portal/nav/back-link";
import { StatusWord } from "@/components/portal/rows";
import { PeopleList, type ListedPerson } from "@/components/portal/sign-ups/people-list";
import { Button } from "@/components/portal/ui/button";
import { formatPrice } from "@/lib/money";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { when } from "@/lib/portal/when";
import { hasRole } from "@/lib/portal/roles";
import {
  countPeople,
  firstGroup,
  groupOf,
  groupsShown,
  parseGroup,
  payText,
  spotsText,
  stateOf,
  type Registration,
} from "@/lib/portal/sign-ups/list";
import { loadEventSettings, loadPeople } from "@/lib/portal/sign-ups/queries";
import { isFree } from "@/lib/portal/sign-ups/settings";

export const metadata: Metadata = { title: "Sign-ups" };

function noteOf(person: Registration, free: boolean, now: Date): string {
  const group = groupOf(person, free);
  if (group === "check") return payText(person) ?? "";
  if (group === "paid" && person.paid_at) return `Paid ${when(person.paid_at, now)}`;
  if (group === "cancelled" && person.cancelled_at) return `Cancelled ${when(person.cancelled_at, now)}`;
  const signedUp = `Signed up ${when(person.created_at, now)}`;
  return group !== "unpaid" && person.pay_method === "cash" ? `Paying cash. ${signedUp}` : signedUp;
}

/** Only what the list shows and searches goes to the browser. */
function listed(person: Registration, free: boolean, now: Date): ListedPerson {
  const { id, first_name, last_name, phone, guardian_name, guardian_phone, payer_name } = person;
  const { status, created_at, said_paid_at, paid_at, cancelled_at } = person;
  return {
    id,
    first_name,
    last_name,
    phone,
    guardian_name,
    guardian_phone,
    payer_name,
    status,
    created_at,
    said_paid_at,
    paid_at,
    cancelled_at,
    note: noteOf(person, free, now),
  };
}

export default async function EventSignUpsPage({ params, searchParams }: PageProps<"/portal/forms/[eventId]">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const found = await loadEventSettings((await params).eventId);
  if (!found) notFound();
  const { event, settings } = found;
  // No sign-ups yet. The event's own page turns them on.
  if (!settings) redirect(`/events/${event.id}`);

  const people = await loadPeople(event.id);
  const now = new Date();
  const free = isFree(settings);
  const editable = event.status !== "cancelled" && Date.parse(event.ends_at) > now.getTime();
  const counts = countPeople(people, settings);
  const summary = { ...event, settings, counts };
  const state = stateOf(summary, now);
  const group = parseGroup((await searchParams).group) ?? firstGroup(counts, free);
  const price = settings.price_cents === null ? (free ? "Free" : null) : formatPrice(settings.price_cents);

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref="/forms" fallbackLabel="Forms" />
        <div className="flex flex-col gap-5 @4xl/main:flex-row @4xl/main:items-start @4xl/main:justify-between">
          <div className="min-w-0 space-y-2">
            <h1 className="page-title break-words">{event.title}</h1>
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <p>{spotsText(summary)}</p>
              {price && <p>{price}</p>}
              <StatusWord tone={state.open ? "good" : "muted"} className="whitespace-normal">
                {state.text}
              </StatusWord>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/forms/${event.id}/add`}>
                <UserPlusIcon aria-hidden />
                Add someone
              </Link>
            </Button>
            {counts.taken > 0 && (
              <Button asChild variant="outline">
                <Link href={`/forms/${event.id}/print`}>
                  <PrinterIcon aria-hidden />
                  Print list
                </Link>
              </Button>
            )}
            {editable && (
              <Button asChild variant="outline">
                <Link href={`/events/${event.id}`}>
                  <PencilIcon aria-hidden />
                  Edit event
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      <PeopleList
        eventId={event.id}
        people={people.map((person) => listed(person, free, now))}
        free={free}
        group={group}
        groups={groupsShown(counts, free, group).map((each) => ({ group: each, count: counts.groups[each] }))}
      />
    </div>
  );
}
