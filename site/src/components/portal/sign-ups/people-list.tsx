"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE } from "@/components/portal/rows";
import { Input } from "@/components/portal/ui/input";
import { TextLinks } from "@/components/portal/view-links";
import {
  fullName,
  GROUP_LABELS,
  groupOf,
  GROUPS,
  matches,
  peopleIn,
  personHref,
  signUpsHref,
  type Group,
  type Registration,
} from "@/lib/portal/sign-ups/list";
import { GroupWord } from "./group-word";

const EMPTY: Record<Group, string> = {
  check: "No payments to check. When someone says they paid, they show up here.",
  owes: "Nobody with a spot still owes.",
  paid: "Nobody is marked paid yet.",
  going: "Nobody has signed up yet.",
  unpaid: "Nobody has left without saying how they're paying.",
  waitlisted: "Nobody is on the waitlist.",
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
  | "payer_name"
  | "status"
  | "created_at"
  | "said_paid_at"
  | "paid_at"
  | "cancelled_at"
> & { /** What they said about paying, or when they signed up, in words. */ note: string };

/**
 * An event's people, one group at a time. Searching looks through all of
 * them, since a payment comes with a name and not a group.
 */
export function PeopleList({
  eventId,
  people,
  free,
  group,
  groups,
}: {
  eventId: string;
  people: ListedPerson[];
  /** The event costs nothing, so nobody owes. */
  free: boolean;
  group: Group;
  /** The groups to list, with how many are in each. */
  groups: { group: Group; count: number }[];
}) {
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  // Someone who says they paid sits under To check, but still holds their place in line.
  const line = people.filter(({ status }) => status === "waitlisted").map(({ id }) => id);
  const shown = searching
    ? GROUPS.flatMap((each) => peopleIn(people, each, free)).filter((person) => matches(person, query))
    : peopleIn(people, group, free);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 @5xl/main:flex-row @5xl/main:items-center @5xl/main:justify-between">
        <TextLinks
          label="People"
          onSelect={() => setQuery("")}
          links={groups.map(({ group: each, count }) => ({
            key: each,
            href: signUpsHref(eventId, each),
            label: GROUP_LABELS[each],
            count,
            current: each === group && !searching,
          }))}
        />
        <div className="relative @5xl/main:w-72">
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
          {searching ? "Nobody by that name or number. A parent may have paid under their own name." : EMPTY[group]}
        </p>
      ) : (
        <ul className="@4xl/main:columns-2 @4xl/main:gap-16 @7xl/main:columns-3">
          {shown.map((person) => (
            <li key={person.id} className="break-inside-avoid">
              <Link href={personHref(person.id)} className={cn(ROW, ROW_PRESS)}>
                {!searching && group === "waitlisted" && (
                  <span className="w-6 shrink-0 text-sm text-muted-foreground tabular-nums">
                    <span className="sr-only">Number </span>
                    {line.indexOf(person.id) + 1}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block break-words", ROW_TITLE)}>{fullName(person)}</span>
                  <span className={cn("block break-words", ROW_DETAIL)}>{person.note}</span>
                </span>
                {searching && <GroupWord group={groupOf(person, free)} />}
                <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
