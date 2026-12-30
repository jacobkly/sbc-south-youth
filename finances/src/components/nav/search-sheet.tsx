"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, SearchIcon } from "lucide-react";
import { placesFor, type NavItem, type NavUser } from "@/components/nav/nav-items";
import { initials } from "@/components/nav/user-avatar";
import { StatusBadge } from "@/components/requests/status-badge";
import { Input } from "@/components/ui/input";
import { ResponsiveSheetContent } from "@/components/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { isDesktop } from "@/lib/media";
import { formatCents } from "@/lib/money";
import { searchEverything, type SearchMatches } from "@/lib/nav/search";
import { DEFAULT_QUEUE_FILTERS, queueHref } from "@/lib/requests/queue";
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

/** Every place someone can go, big enough to tap without aiming. */
function PlaceTiles({ places }: { places: NavItem[] }) {
  return (
    <section aria-label="Go to" className="px-3">
      <h3 className="pb-2 text-sm text-muted-foreground">Go to</h3>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {places.map((place) => (
          <li key={place.href}>
            <SheetClose asChild>
              <Link
                href={place.href}
                className="flex min-h-22 flex-col justify-between gap-3 rounded-2xl bg-muted p-4 text-[1.0625rem] leading-tight font-semibold outline-none transition-[scale] focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] motion-reduce:active:scale-100"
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
  const closeRef = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState("");
  const [found, setFound] = useState<{ term: string; matches: SearchMatches | null } | null>(null);
  const term = text.trim();

  useEffect(() => {
    if (!term) return;
    let current = true;
    const timer = setTimeout(() => {
      searchEverything(createClient(), term, user.id).then(
        (matches) => current && setFound({ term, matches }),
        () => current && setFound({ term, matches: null }),
      );
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [term, user.id]);

  const needle = term.toLowerCase();
  const places = placesFor(user).filter((place) => place.label.toLowerCase().includes(needle));
  const allHref = queueHref({ ...DEFAULT_QUEUE_FILTERS, tab: "all", q: term });
  // The last results stay up while the next ones load, so the list doesn't blink on every letter.
  const matches = term ? (found?.matches ?? null) : null;
  const settled = found?.term === term;
  const none = settled && matches !== null && matches.requests.length + matches.payees.length === 0;
  const nothing = none && places.length === 0;

  return (
    <>
      <form
        role="search"
        className="relative shrink-0 p-4 pr-18"
        onSubmit={(event) => {
          event.preventDefault();
          if (!term) return;
          closeRef.current?.click();
          // Enter lists every matching request, unless what they typed only names a page.
          router.push(none && places.length === 1 ? places[0].href : allHref);
        }}
      >
        <SearchIcon className="pointer-events-none absolute top-1/2 left-8 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          name="q"
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Search requests, payees, and pages"
          placeholder="Search or go to…"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="rounded-full border-transparent bg-muted pl-12 dark:bg-muted"
        />
        <SheetClose ref={closeRef} className="hidden" tabIndex={-1} aria-hidden />
      </form>

      <div
        className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-2 pb-2"
        aria-busy={term !== "" && !settled}
      >
        {!term && <PlaceTiles places={places} />}
        {term && places.length > 0 && (
          <Group title="Go to">
            {places.map((place) => (
              <li key={place.href}>
                <SheetClose asChild>
                  <Link href={place.href} className={ROW}>
                    <place.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    {place.label}
                  </Link>
                </SheetClose>
              </li>
            ))}
          </Group>
        )}
        {matches && matches.requests.length > 0 && (
          <Group title="Requests">
            {matches.requests.map((request) => (
              <li key={request.id}>
                <SheetClose asChild>
                  <Link href={`/admin/requests/${request.id}`} className={ROW}>
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="block truncate font-medium">{request.payee?.full_name ?? "No payee yet"}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {request.vendor || request.description || "No details yet"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right leading-snug">
                      <span className="block font-medium tabular-nums">{formatCents(request.amount_cents)}</span>
                      <StatusBadge status={request.status} />
                    </span>
                  </Link>
                </SheetClose>
              </li>
            ))}
            <li>
              <SheetClose asChild>
                <Link href={allHref} className={`${ROW} text-muted-foreground hover:text-foreground`}>
                  <span className="min-w-0 flex-1 truncate">All requests matching “{term}”</span>
                  <ArrowRightIcon className="size-5 shrink-0" aria-hidden />
                </Link>
              </SheetClose>
            </li>
          </Group>
        )}
        {matches && matches.payees.length > 0 && (
          <Group title="Payees">
            {matches.payees.map((payee) => (
              <li key={payee.id}>
                <SheetClose asChild>
                  <Link href={`/admin/payees/${payee.id}`} className={ROW}>
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold"
                    >
                      {initials(payee.full_name)}
                    </span>
                    <span className="truncate">{payee.full_name}</span>
                  </Link>
                </SheetClose>
              </li>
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

/** Goes to any page, or finds a request or a payee, from anywhere. */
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
        className="gap-0 overflow-hidden touch:h-[92dvh] desktop:h-[min(40rem,85dvh)]"
        onOpenAutoFocus={(event) => {
          // With a keyboard, straight to typing. On a phone the places show first, without the keyboard over them.
          if (!isDesktop() || !(event.currentTarget instanceof HTMLElement)) return;
          event.preventDefault();
          event.currentTarget.querySelector<HTMLInputElement>("input[type=search]")?.focus();
        }}
      >
        <SheetTitle className="sr-only">Search or go to</SheetTitle>
        <SheetDescription className="sr-only">Pick a page, or type to find a request or a payee.</SheetDescription>
        <SearchBody user={user} />
      </ResponsiveSheetContent>
    </Sheet>
  );
}
