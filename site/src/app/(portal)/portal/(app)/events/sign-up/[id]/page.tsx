import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PencilIcon } from "lucide-react";
import { ContactButtons } from "@/components/portal/contact-buttons";
import { Column, Columns } from "@/components/portal/nav/columns";
import { BackLink } from "@/components/portal/nav/back-link";
import { GroupWord } from "@/components/portal/sign-ups/group-word";
import { PersonActions } from "@/components/portal/sign-ups/person-actions";
import { ReadOnlyNotice } from "@/components/portal/sign-ups/read-only-notice";
import { DETAIL } from "@/components/portal/rows";
import { Button } from "@/components/portal/ui/button";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { when } from "@/lib/portal/when";
import { hasRole } from "@/lib/portal/roles";
import {
  countPeople,
  fullName,
  GROUP_LABELS,
  groupOf,
  hasRoom,
  payText,
  personHref,
  signUpsHref,
  spotsText,
  type RegistrationStatus,
} from "@/lib/portal/sign-ups/list";
import { loadEventSettings, loadPeople, loadPerson } from "@/lib/portal/sign-ups/queries";
import { reminderFor } from "@/lib/portal/sign-ups/remind";
import { isFree } from "@/lib/portal/sign-ups/settings";

export const metadata: Metadata = { title: "Sign-up" };

/** "Yesterday at 7:00 PM", as a fact on its own line. */
function whenCapital(instant: string, now: Date): string {
  const text = when(instant, now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default async function PersonPage({ params }: PageProps<"/portal/events/sign-up/[id]">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const person = await loadPerson((await params).id);
  if (!person) notFound();
  const [found, people] = await Promise.all([loadEventSettings(person.event_id), loadPeople(person.event_id)]);
  if (!found?.settings) notFound();

  const now = new Date();
  const readOnly = readPortalEnv().appEnv === "staging";
  const { event, settings } = found;
  const free = isFree(settings);
  const group = groupOf(person, free);
  const counts = countPeople(people, settings);
  const room = hasRoom(settings, counts);
  // Everyone waiting counts, whether or not they say they paid. They come in order of signing up.
  const place = people.filter(({ status }) => status === "waitlisted").findIndex(({ id }) => id === person.id) + 1;
  // Someone put back keeps their spot only if one is left and there's nothing to pay first.
  const putBackTo: RegistrationStatus = !room ? "waitlisted" : free || person.paid_at ? "registered" : "unpaid";
  const facts = [
    ["Event", event.title],
    ["Signed up", whenCapital(person.created_at, now)],
    ["Place in line", place > 0 ? `${place} of ${counts.waiting}` : null],
    ["Paying", !person.paid_at && payText(person)],
    ["Said so", !person.paid_at && person.said_paid_at && whenCapital(person.said_paid_at, now)],
    // A cancelled person keeps the day they paid, since they may be owed a refund.
    ["Paid", person.paid_at && whenCapital(person.paid_at, now)],
    ["Cancelled", person.cancelled_at && whenCapital(person.cancelled_at, now)],
    ["Age", person.is_minor ? "Under 18" : "18 or older"],
    ["Phone", person.phone],
    ["Email", person.email],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <div className="space-y-12">
      <div className="space-y-3">
        <BackLink
          fallbackHref={signUpsHref(person.event_id, group)}
          fallbackLabel={GROUP_LABELS[group]}
        />
        <header className="space-y-2">
          <h1 className="page-title break-words">{fullName(person)}</h1>
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <GroupWord group={group} />
            <p className="text-sm text-muted-foreground">{spotsText({ settings, counts })}</p>
          </div>
        </header>
      </div>

      {readOnly && <ReadOnlyNotice />}

      {/* On a phone the details come before the contacts. On a wide screen they sit beside both. */}
      <Columns className="@4xl/main:grid-rows-[auto_1fr]">
        <PersonActions
          id={person.id}
          eventId={person.event_id}
          firstName={person.first_name}
          group={group}
          hasSpot={person.status === "registered"}
          putBackTo={putBackTo}
          room={room}
          reminder={reminderFor(person, event.title, settings)}
          readOnly={readOnly}
        />

        <section
          aria-labelledby="details-heading"
          className="min-w-0 space-y-3 @4xl/main:col-start-2 @4xl/main:row-span-2 @4xl/main:row-start-1"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="details-heading" className="section-title">
              Details
            </h2>
            <Button asChild variant="ghost" className="-mr-3">
              <Link href={`${personHref(person.id)}/edit`}>
                <PencilIcon aria-hidden />
                Edit
              </Link>
            </Button>
          </div>
          <dl className="divide-y">
            {facts.map(([label, value]) => (
              <div key={label} className={DETAIL}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>
          <ContactButtons email={person.email} phone={person.phone} />
        </section>

        <Column className="@4xl/main:col-start-1">
          {person.guardian_name && (
            <Contact
              id="parent"
              heading="Parent or guardian"
              name={person.guardian_name}
              phone={person.guardian_phone}
              note={person.guardian_agreed ? "Said yes to them going." : null}
            />
          )}
          {person.emergency_name && (
            <Contact
              id="emergency"
              heading="Emergency contact"
              name={person.emergency_name}
              phone={person.emergency_phone}
              note={null}
            />
          )}
          {person.food_note && <Note id="food" heading="Food" text={person.food_note} />}
          {person.other_note && <Note id="other" heading="Anything else" text={person.other_note} />}

          <p className="text-sm text-muted-foreground">These answers are deleted 60 days after the event.</p>
        </Column>
      </Columns>
    </div>
  );
}

/** Something they added in their own words. */
function Note({ id, heading, text }: { id: string; heading: string; text: string }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2 id={`${id}-heading`} className="section-title">
        {heading}
      </h2>
      <p className="break-words whitespace-pre-line">{text}</p>
    </section>
  );
}

function Contact({
  id,
  heading,
  name,
  phone,
  note,
}: {
  id: string;
  heading: string;
  name: string;
  phone: string | null;
  note: string | null;
}) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2 id={`${id}-heading`} className="section-title">
        {heading}
      </h2>
      <div className="space-y-0.5">
        <p className="break-words">{name}</p>
        {phone && <p className="text-muted-foreground">{phone}</p>}
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <ContactButtons email={null} phone={phone} />
    </section>
  );
}
