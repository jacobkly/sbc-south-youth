import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/portal/nav/back-link";
import { PrintButton } from "@/components/portal/sign-ups/print-button";
import { formatDate, todayInLA } from "@/lib/dates";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { whenLabel } from "@/lib/portal/events/list";
import { hasRole } from "@/lib/portal/roles";
import { groupOf, peopleGoing, signUpsHref, type Registration } from "@/lib/portal/sign-ups/list";
import { loadEventSettings, loadPeople } from "@/lib/portal/sign-ups/queries";
import { isFree } from "@/lib/portal/sign-ups/settings";

export const metadata: Metadata = { title: "Print list" };

/** Everyone with a spot, on paper for the day: who they are, who to call, and what to know. */
export default async function PrintListPage({ params }: PageProps<"/portal/events/[id]/sign-ups/print">) {
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "owner")) notFound();
  const found = await loadEventSettings((await params).id);
  if (!found?.settings) notFound();
  const { event, settings } = found;
  const people = peopleGoing(await loadPeople(event.id));
  const free = isFree(settings);
  const today = todayInLA();

  return (
    <div className="space-y-8 print:space-y-5">
      <div className="space-y-3">
        <div className="print:hidden">
          <BackLink fallbackHref={signUpsHref(event.id)} fallbackLabel="Sign-ups" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <header className="min-w-0 space-y-1">
            <h1 className="page-title break-words">{event.title}</h1>
            <p className="text-muted-foreground">
              {whenLabel(event, today)}. {people.length} going, as of {formatDate(today)}.
            </p>
          </header>
          {people.length > 0 && <PrintButton />}
        </div>
        <p className="text-sm text-muted-foreground print:hidden">
          This has names and phone numbers, so hand it only to leaders and shred it after.
        </p>
      </div>

      {people.length === 0 ? (
        <p className="py-4 text-muted-foreground">Nobody has a spot yet, so there&apos;s nothing to print.</p>
      ) : (
        <ul className="divide-y border-y">
          {people.map((person) => (
            <PersonLine key={person.id} person={person} free={free} />
          ))}
        </ul>
      )}
    </div>
  );
}

function PersonLine({ person, free }: { person: Registration; free: boolean }) {
  const paid = groupOf(person, free);
  return (
    <li className="grid break-inside-avoid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-3 py-4 text-sm @xl/main:grid-cols-3 print:py-3">
      <div className="min-w-0 break-words">
        <p className="text-base font-semibold">
          {person.last_name}, {person.first_name}
        </p>
        <p>
          {person.is_minor ? "Under 18" : "18 or older"}
          {paid === "paid" && ", paid"}
          {paid === "owes" && ", owes"}
          {paid === "check" && ", payment not checked"}
        </p>
        <p>{person.phone}</p>
      </div>
      <Contact label="Parent" name={person.guardian_name} phone={person.guardian_phone} />
      <Contact label="Emergency" name={person.emergency_name} phone={person.emergency_phone} />
      {(person.food_note || person.other_note) && (
        <div className="min-w-0 space-y-1 break-words @xl/main:col-span-3">
          {person.food_note && (
            <p>
              <span className="font-semibold">Food:</span> {person.food_note}
            </p>
          )}
          {person.other_note && (
            <p>
              <span className="font-semibold">Other:</span> {person.other_note}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function Contact({ label, name, phone }: { label: string; name: string | null; phone: string | null }) {
  if (!name) return <div className="hidden @xl/main:block" />;
  return (
    <div className="min-w-0 break-words">
      <p className="text-muted-foreground">{label}</p>
      <p>{name}</p>
      {phone && <p>{phone}</p>}
    </div>
  );
}
