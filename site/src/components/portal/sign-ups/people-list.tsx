"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { Badge } from "@/components/portal/ui/badge";
import { Input } from "@/components/portal/ui/input";
import {
  countStatuses,
  fullName,
  matches,
  peopleIn,
  personHref,
  signUpsHref,
  STATUS_LABELS,
  STATUSES,
  type Registration,
  type RegistrationStatus,
} from "@/lib/portal/sign-ups/list";

const TAB =
  "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-medium " +
  "text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 " +
  "aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm " +
  "sm:min-w-32 dark:aria-[current=page]:bg-input/30";

const ROW =
  "flex min-w-0 items-center gap-3 px-4 py-3 outline-none hover:bg-muted/50 " +
  "focus-visible:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset";

const EMPTY: Record<RegistrationStatus, string> = {
  waitlisted: "Nobody is waiting to pay.",
  registered: "Nobody has paid yet. Open someone on the waitlist to mark them paid.",
  cancelled: "Nobody has cancelled.",
};

/** What the list needs of a person. Their other answers stay on their own page. */
export type ListedPerson = Pick<
  Registration,
  | "id"
  | "first_name"
  | "last_name"
  | "phone"
  | "guardian_name"
  | "guardian_phone"
  | "status"
  | "created_at"
  | "paid_at"
  | "cancelled_at"
> & { /** When they signed up, paid, or cancelled, in words. */ note: string };

/**
 * An event's people, one status at a time. Searching looks through all of
 * them, since a payment comes with a name and not a status.
 */
export function PeopleList({
  eventId,
  people,
  status,
}: {
  eventId: string;
  people: ListedPerson[];
  status: RegistrationStatus;
}) {
  const [query, setQuery] = useState("");
  const counts = countStatuses(people);
  const searching = query.trim() !== "";
  const place = new Map(peopleIn(people, "waitlisted").map((person, index) => [person.id, index + 1]));
  const shown = searching
    ? STATUSES.flatMap((each) => peopleIn(people, each)).filter((person) => matches(person, query))
    : peopleIn(people, status);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between">
        <nav aria-label="Status" className="flex w-full rounded-lg bg-muted p-[3px] sm:w-fit">
          {STATUSES.map((each) => (
            <Link
              key={each}
              href={signUpsHref(eventId, each)}
              aria-current={each === status && !searching ? "page" : undefined}
              onClick={() => setQuery("")}
              className={TAB}
            >
              {STATUS_LABELS[each]}
              <span className="text-xs tabular-nums opacity-70">{counts[each]}</span>
            </Link>
          ))}
        </nav>
        <div className="relative @3xl/main:w-72">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search by name or phone"
            placeholder="Name or phone"
            autoComplete="off"
            className="h-11 pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <p role="status" className="sr-only">
        {searching ? `${shown.length} found` : ""}
      </p>

      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-balance text-muted-foreground">
          {searching ? "Nobody by that name or number. A parent may have paid under their own name." : EMPTY[status]}
        </p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {shown.map((person) => (
            <li key={person.id}>
              <Link href={personHref(person.id)} className={ROW}>
                {!searching && status === "waitlisted" && (
                  <span className="w-6 shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                    <span className="sr-only">Number </span>
                    {place.get(person.id)}
                  </span>
                )}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-medium break-words">{fullName(person)}</p>
                  <p className="text-sm text-muted-foreground">{person.note}</p>
                </div>
                {searching && (
                  <Badge variant={person.status === "registered" ? "default" : "secondary"}>
                    {STATUS_LABELS[person.status]}
                  </Badge>
                )}
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
