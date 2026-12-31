"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchIcon, XIcon } from "lucide-react";
import { useNav } from "@/components/portal/nav/nav-actions";
import { initials } from "@/components/portal/nav/user-avatar";
import { Button } from "@/components/portal/ui/button";
import { Input } from "@/components/portal/ui/input";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetTitle } from "@/components/portal/ui/sheet";
import { formatDate, laDateOf } from "@/lib/dates";
import { isDesktop } from "@/lib/media";
import { findPlaces, type NavItem, type NavUser } from "@/lib/portal/nav-items";
import { countMatches, searchPortal, type SearchMatches } from "@/lib/portal/nav/search";
import { personHref } from "@/lib/portal/sign-ups/list";
import { createClient } from "@/lib/supabase/client";

const ROW =
  "flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-base outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring";
/** How long typing pauses before it searches. */
const PAUSE_MS = 200;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="px-3 pb-1 text-sm text-muted-foreground">{title}</h3>
      <ul>{children}</ul>
    </section>
  );
}

function Match({ href, title, detail, mark }: { href: string; title: string; detail?: string; mark?: ReactNode }) {
  return (
    <li>
      <SheetClose asChild>
        <Link href={href} className={ROW}>
          {mark}
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block truncate font-medium">{title}</span>
            {detail && <span className="block truncate text-sm text-muted-foreground">{detail}</span>}
          </span>
        </Link>
      </SheetClose>
    </li>
  );
}

/** Every place someone can go, big enough to tap without aiming. */
function PlaceTiles({ places }: { places: NavItem[] }) {
  return (
    <section aria-label="Go to" className="px-2">
      <h3 className="pb-2 text-sm text-muted-foreground">Go to</h3>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {places.map((place) => (
          <li key={place.href}>
            <SheetClose asChild>
              <Link
                href={place.href}
                className="flex min-h-22 flex-col justify-between gap-3 rounded-2xl bg-muted p-4 text-[1.0625rem] font-semibold outline-none transition-[scale] focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] motion-reduce:active:scale-100"
              >
                <place.icon className="size-5.5 text-muted-foreground" aria-hidden />
                {place.label}
              </Link>
            </SheetClose>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SearchBody({ user }: { user: NavUser }) {
  const router = useRouter();
  const nav = useNav();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ term: string; matches: SearchMatches | null } | null>(null);
  const term = text.trim();
  const { roles } = user;

  useEffect(() => {
    if (!term) return;
    let current = true;
    const timer = setTimeout(() => {
      searchPortal(createClient(), term, roles).then(
        (matches) => current && setFound({ term, matches }),
        () => current && setFound({ term, matches: null }),
      );
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [term, roles]);

  const places = findPlaces(nav, term);
  // The last results stay up while the next ones load, so the list doesn't blink on every letter.
  const matches = term ? (found?.matches ?? null) : null;
  const settled = found?.term === term;
  const nothing = settled && matches && countMatches(matches) + places.length === 0;

  return (
    <>
      <form
        role="search"
        className="sticky top-0 z-10 flex items-center gap-2 bg-popover p-4"
        onSubmit={(event) => {
          event.preventDefault();
          // Enter goes to the only place that matches. Otherwise it just puts the keyboard away.
          if (term && places.length === 1 && (!matches || countMatches(matches) === 0)) {
            closeRef.current?.click();
            router.push(places[0].href);
            return;
          }
          if (!isDesktop() && document.activeElement instanceof HTMLElement) document.activeElement.blur();
        }}
      >
        <div className="relative min-w-0 flex-1">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            name="q"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search the portal"
            placeholder="Search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="rounded-full border-transparent bg-muted pl-12 dark:bg-muted"
          />
        </div>
        <SheetClose asChild>
          <Button ref={closeRef} variant="secondary" size="icon" aria-label="Close" className="size-12 shrink-0">
            <XIcon className="size-5" />
          </Button>
        </SheetClose>
      </form>

      <div className="space-y-5 px-2 pb-2" aria-busy={term !== "" && !settled}>
        {!term && <PlaceTiles places={places} />}
        {term && places.length > 0 && (
          <Group title="Go to">
            {places.map((place) => (
              <Match
                key={place.href}
                href={place.href}
                title={place.label}
                mark={<place.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
              />
            ))}
          </Group>
        )}
        {matches && matches.people.length > 0 && (
          <Group title="People">
            {matches.people.map((person) => (
              <Match
                key={person.id}
                href={`/people/${person.id}`}
                title={person.name}
                mark={
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold"
                  >
                    {initials(person.name)}
                  </span>
                }
              />
            ))}
          </Group>
        )}
        {matches && matches.events.length > 0 && (
          <Group title="Events">
            {matches.events.map((event) => (
              <Match
                key={event.id}
                href={`/events/${event.id}`}
                title={event.title}
                detail={formatDate(laDateOf(event.starts_at))}
              />
            ))}
          </Group>
        )}
        {matches && matches.signUps.length > 0 && (
          <Group title="On a form">
            {matches.signUps.map((person) => (
              <Match key={person.id} href={personHref(person.id)} title={person.name} detail={person.event} />
            ))}
          </Group>
        )}
        <p role="status" className="px-3 text-muted-foreground empty:hidden">
          {nothing ? `Nothing matches “${term}”.` : null}
          {term && settled && !found?.matches ? "Couldn't search just now. Check your connection and try again." : null}
        </p>
      </div>
    </>
  );
}

/** Goes to any screen, or finds a person or an event, from anywhere. */
export function SearchSheet({
  user,
  open,
  onOpenChange,
}: {
  user: NavUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <ResponsiveSheetContent
        ownClose
        className="gap-0 touch:h-[92dvh] desktop:h-[min(40rem,85dvh)] desktop:max-w-xl"
        onOpenAutoFocus={(event) => {
          // With a keyboard, straight to typing. On a phone the places show first, without the keyboard over them.
          if (!isDesktop() || !(event.currentTarget instanceof HTMLElement)) return;
          event.preventDefault();
          event.currentTarget.querySelector<HTMLInputElement>("input[type=search]")?.focus();
        }}
      >
        <SheetTitle className="sr-only">Search or go to</SheetTitle>
        <SheetDescription className="sr-only">Pick a screen, or type to find something.</SheetDescription>
        <SearchBody user={user} />
      </ResponsiveSheetContent>
    </Sheet>
  );
}
