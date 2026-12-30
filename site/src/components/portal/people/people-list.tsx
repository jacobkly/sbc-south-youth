"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { UserAvatar } from "@/components/portal/nav/user-avatar";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import { Input } from "@/components/portal/ui/input";
import { searchPeople, STATUS_LABELS, type Person } from "@/lib/portal/people/list";
import { ROLE_LABELS } from "@/lib/portal/roles";
import { STATUS_TONES } from "./status-tones";

/** Search only helps once there are a few people to look through. */
const SEARCH_FROM = 6;

/**
 * Everyone with an account, each opening their page, with a search once the
 * list grows. Invites still waiting come first. On a wide list, each person's
 * roles and status sit at the end of their row.
 */
export function PeopleList({ people }: { people: Person[] }) {
  const [query, setQuery] = useState("");
  const matches = searchPeople(people, query);
  const waiting = matches.filter((person) => person.status === "invited");
  const shown = [...waiting, ...matches.filter((person) => person.status !== "invited")];
  const searching = query.trim() !== "";

  return (
    <div className="space-y-6">
      {people.length >= SEARCH_FROM && (
        <div className="relative @4xl/main:w-96">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search people"
            aria-describedby="people-count"
            placeholder="Search by name, email, or role"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="pl-11"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      )}

      {shown.length === 0 ? (
        <p className="py-6 text-muted-foreground">No one matches &ldquo;{query.trim()}&rdquo;.</p>
      ) : (
        <ul className="@4xl/main:space-y-1" aria-label="People">
          {shown.map((person) => (
            <li key={person.id}>
              <PersonRow person={person} />
            </li>
          ))}
        </ul>
      )}

      <p id="people-count" className="sr-only" aria-live="polite">
        {searching ? `${shown.length} of ${people.length} people` : `${people.length} people`}
      </p>
    </div>
  );
}

function PersonRow({ person }: { person: Person }) {
  const status = person.status === "active" ? null : person.status;
  return (
    <Link href={`/people/${person.id}`} className={cn(ROW, ROW_PRESS, "gap-4")}>
      <UserAvatar name={person.name} path={person.avatarPath} className="size-11" />
      <div className="min-w-0 flex-1 space-y-1 @4xl/main:flex @4xl/main:items-center @4xl/main:gap-8 @4xl/main:space-y-0">
        <div className="min-w-0 @4xl/main:flex-[1.4]">
          <p className="flex min-w-0 items-baseline gap-1.5">
            <span className={cn("truncate", ROW_TITLE)}>{person.name}</span>
            {person.you && <span className="shrink-0 text-sm text-muted-foreground">(you)</span>}
          </p>
          <p className={cn("truncate", ROW_DETAIL)}>{person.email}</p>
        </div>
        {(status || person.roles.length > 0) && (
          <p className="flex flex-wrap items-baseline gap-x-3 text-sm @4xl/main:flex-1">
            {status && <StatusWord tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</StatusWord>}
            {person.roles.length > 0 && (
              <span className="min-w-0">{person.roles.map((role) => ROLE_LABELS[role]).join(" · ")}</span>
            )}
          </p>
        )}
        <p className={cn("@4xl/main:w-44 @4xl/main:shrink-0 @4xl/main:text-right", ROW_DETAIL)}>{person.seen}</p>
      </div>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
