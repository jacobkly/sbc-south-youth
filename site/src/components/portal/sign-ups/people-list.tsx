"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import { Input } from "@/components/portal/ui/input";
import { TextLinks } from "@/components/portal/view-links";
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
import { STATUS_TONES } from "./status-tones";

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
    <div className="space-y-6">
      <div className="flex flex-col gap-3 @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between">
        <TextLinks
          label="Status"
          onSelect={() => setQuery("")}
          links={STATUSES.map((each) => ({
            key: each,
            href: signUpsHref(eventId, each),
            label: STATUS_LABELS[each],
            count: counts[each],
            current: each === status && !searching,
          }))}
        />
        <div className="relative @3xl/main:w-72">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search by name or phone"
            placeholder="Name or phone"
            autoComplete="off"
            className="pl-11"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>

      <p role="status" className="sr-only">
        {searching ? `${shown.length} found` : ""}
      </p>

      {shown.length === 0 ? (
        <p className="max-w-prose py-6 text-muted-foreground">
          {searching ? "Nobody by that name or number. A parent may have paid under their own name." : EMPTY[status]}
        </p>
      ) : (
        <ul className="@4xl/main:columns-2 @4xl/main:gap-16 @7xl/main:columns-3">
          {shown.map((person) => (
            <li key={person.id} className="break-inside-avoid">
              <Link href={personHref(person.id)} className={cn(ROW, ROW_PRESS)}>
                {!searching && status === "waitlisted" && (
                  <span className="w-6 shrink-0 text-sm text-muted-foreground tabular-nums">
                    <span className="sr-only">Number </span>
                    {place.get(person.id)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block break-words", ROW_TITLE)}>{fullName(person)}</span>
                  <span className={cn("block", ROW_DETAIL)}>{person.note}</span>
                </span>
                {searching && (
                  <StatusWord tone={STATUS_TONES[person.status]}>{STATUS_LABELS[person.status]}</StatusWord>
                )}
                <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
