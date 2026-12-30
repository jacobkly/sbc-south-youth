"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { UserAvatar } from "@/components/portal/nav/user-avatar";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import { Input } from "@/components/portal/ui/input";
import { TextLinks } from "@/components/portal/view-links";
import { accessSummary, peopleWithAccess, type AccessApp } from "@/lib/portal/people/access";
import { searchPeople, STATUS_LABELS, type Person } from "@/lib/portal/people/list";
import { STATUS_TONES } from "./status-tones";

/** Search only helps once there are a few people to look through. */
const SEARCH_FROM = 6;

const VIEWS: { app: AccessApp | null; label: string }[] = [
  { app: null, label: "Everyone" },
  { app: "finances", label: "Finances" },
  { app: "portal", label: "Portal" },
];

/**
 * Everyone with an account, each opening their page, with a search once the
 * list grows and a view of who can open each app. Invites still waiting come
 * first. On a wide list, what each person can do sits beside their name.
 */
export function PeopleList({ people, app }: { people: Person[]; app: AccessApp | null }) {
  const [query, setQuery] = useState("");
  const inView = peopleWithAccess(people, app);
  const matches = searchPeople(inView, query);
  const waiting = matches.filter((person) => person.status === "invited");
  const shown = [...waiting, ...matches.filter((person) => person.status !== "invited")];
  const searching = query.trim() !== "";

  return (
    <div className="space-y-6">
      {people.length > 1 && (
        <TextLinks
          label="Who can open what"
          links={VIEWS.map((view) => ({
            key: view.app ?? "all",
            href: view.app ? `/people?app=${view.app}` : "/people",
            label: view.label,
            current: view.app === app,
            count: peopleWithAccess(people, view.app).length,
          }))}
        />
      )}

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
        {searching ? `${shown.length} of ${inView.length} people` : `${inView.length} people`}
      </p>
    </div>
  );
}

function PersonRow({ person }: { person: Person }) {
  const status = person.status === "active" ? null : person.status;
  const { finances, portal } = accessSummary(person.roles);
  const owner = person.roles.includes("owner");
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
        <div className="space-y-0.5 text-sm empty:hidden @4xl/main:flex-[1.2]">
          {owner ? (
            <p>Owner</p>
          ) : (
            <>
              {finances && <AppAccess app="Finances" can={finances} />}
              {portal && <AppAccess app="Portal" can={portal} />}
            </>
          )}
        </div>
        <p
          className={cn(
            "flex flex-wrap items-baseline gap-x-3 @4xl/main:w-44 @4xl/main:shrink-0 @4xl/main:flex-col @4xl/main:items-end",
            ROW_DETAIL,
          )}
        >
          {status && <StatusWord tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</StatusWord>}
          <span>{person.seen}</span>
        </p>
      </div>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

/** One app, and what they can do in it. */
function AppAccess({ app, can }: { app: string; can: string }) {
  return (
    <p>
      <span className="text-muted-foreground">{app}:</span> {can}
    </p>
  );
}
