import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeftIcon } from "lucide-react";
import { ContactButtons } from "@/components/portal/contact-buttons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { PersonActions } from "@/components/portal/sign-ups/person-actions";
import { ReadOnlyNotice } from "@/components/portal/sign-ups/read-only-notice";
import { Badge } from "@/components/portal/ui/badge";
import { Button } from "@/components/portal/ui/button";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { when } from "@/lib/portal/posts/list";
import { hasRole } from "@/lib/portal/roles";
import { countStatuses, fullName, peopleIn, signUpsHref, spotsText, STATUS_LABELS } from "@/lib/portal/sign-ups/list";
import { loadEventSettings, loadPeople, loadPerson } from "@/lib/portal/sign-ups/queries";

export const metadata: Metadata = { title: "Sign-up" };

/** "Yesterday at 7:00 PM", as a fact on its own line. */
function whenCapital(instant: string, now: Date): string {
  const text = when(instant, now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default async function PersonPage({ params }: PageProps<"/portal/sign-ups/person/[id]">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const person = await loadPerson((await params).id);
  if (!person) notFound();
  const [found, people] = await Promise.all([loadEventSettings(person.event_id), loadPeople(person.event_id)]);
  if (!found?.settings) notFound();

  const now = new Date();
  const readOnly = readPortalEnv().appEnv === "staging";
  const place = peopleIn(people, "waitlisted").findIndex(({ id }) => id === person.id) + 1;
  const facts = [
    ["Event", found.event.title],
    ["Signed up", whenCapital(person.created_at, now)],
    ["Place in line", place > 0 ? `${place} of ${countStatuses(people).waitlisted}` : null],
    // A cancelled person keeps the day they paid, since they may be owed a refund.
    ["Paid", person.paid_at && whenCapital(person.paid_at, now)],
    ["Cancelled", person.cancelled_at && whenCapital(person.cancelled_at, now)],
    ["Age", person.is_minor ? "Under 18" : "18 or older"],
    ["Phone", person.phone],
    ["Email", person.email],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-3">
        <div>
          <Button variant="ghost" className="-ml-3 h-11 px-3 text-muted-foreground" asChild>
            <Link href={signUpsHref(person.event_id, person.status)}>
              <ChevronLeftIcon aria-hidden />
              {STATUS_LABELS[person.status]}
            </Link>
          </Button>
        </div>
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{fullName(person)}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Badge variant={person.status === "registered" ? "default" : "secondary"}>
              {STATUS_LABELS[person.status]}
            </Badge>
            <p className="text-sm text-muted-foreground">
              {spotsText({ settings: found.settings, counts: countStatuses(people) })}
            </p>
          </div>
        </header>
      </div>

      {readOnly && <ReadOnlyNotice />}
      <PersonActions
        id={person.id}
        eventId={person.event_id}
        firstName={person.first_name}
        status={person.status}
        readOnly={readOnly}
      />

      <section aria-labelledby="details-heading" className="space-y-3">
        <h2 id="details-heading" className="text-lg font-semibold">
          Details
        </h2>
        <dl className="divide-y overflow-hidden rounded-xl border bg-card">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-wrap gap-x-3 p-4">
              <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <ContactButtons email={person.email} phone={person.phone} />
      </section>

      {person.guardian_name && (
        <Contact
          id="parent"
          heading="Parent or guardian"
          name={person.guardian_name}
          phone={person.guardian_phone}
          note={person.guardian_agreed ? "Said yes to them going." : null}
        />
      )}
      <Contact
        id="emergency"
        heading="Emergency contact"
        name={person.emergency_name}
        phone={person.emergency_phone}
        note={null}
      />
      {person.food_note && <Note id="food" heading="Food" text={person.food_note} />}
      {person.other_note && <Note id="other" heading="Anything else" text={person.other_note} />}

      <p className="text-sm text-muted-foreground">These answers are deleted 60 days after the event.</p>
    </NarrowPage>
  );
}

/** Something they added in their own words. */
function Note({ id, heading, text }: { id: string; heading: string; text: string }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2 id={`${id}-heading`} className="text-lg font-semibold">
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
      <h2 id={`${id}-heading`} className="text-lg font-semibold">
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
