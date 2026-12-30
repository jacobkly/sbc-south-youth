"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDownIcon } from "lucide-react";
import { ActivityFeed } from "@/components/portal/activity/activity-feed";
import { ActivityFeedSkeleton } from "@/components/portal/activity/activity-skeleton";
import { EmptyState } from "@/components/portal/empty-state";
import { Button } from "@/components/portal/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/portal/ui/dropdown-menu";
import type { IsoDate } from "@/lib/dates";
import type { DayView } from "@/lib/portal/activity/feed";
import {
  activityHref,
  DEFAULT_ACTIVITY_FILTERS,
  kindLabel,
  kindsFor,
  MAX_ACTIVITY_EVENTS,
  SCOPE_LABELS,
  withScope,
  type ActivityFilters,
  type ActivityKind,
  type ActivityScope,
} from "@/lib/portal/activity/filters";

/** Someone the person filter offers. */
export type ActivityPerson = { id: string; label: string };

/**
 * The Activity screen's filters, feed, and "Load more". The filters live in
 * the URL and the server loads the feed for them. This shows each change
 * right away, with a placeholder feed while the next one loads.
 */
export function ActivityView({
  filters,
  visible,
  people,
  days,
  older,
  capped,
}: {
  filters: ActivityFilters;
  /** The apps this person's roles show. */
  visible: ActivityScope[];
  people: ActivityPerson[];
  days: DayView[];
  /** Where "Load more" reaches back to, or null when there's nothing older. */
  older: IsoDate | null;
  /** There's more activity than the screen loads, so older activity can't be shown. */
  capped: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(filters);

  function navigate(next: ActivityFilters) {
    startTransition(() => {
      setShown(next);
      router.replace(activityHref(next), { scroll: false });
    });
  }

  const clear = () => navigate(DEFAULT_ACTIVITY_FILTERS);
  const switching = shown.scope !== filters.scope || shown.person !== filters.person || shown.kind !== filters.kind;
  const loadingMore = pending && !switching && shown.since !== filters.since;
  const filtered = shown.scope !== "all" || shown.person !== null || shown.kind !== "all";
  const kinds = kindsFor(visible, shown.scope);
  const personLabel = shown.person
    ? (people.find((person) => person.id === shown.person)?.label ?? "Someone")
    : "Anyone";

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filters">
        {visible.length > 1 && (
          <FilterMenu
            label="App"
            value={shown.scope === "all" ? "All apps" : SCOPE_LABELS[shown.scope]}
            active={shown.scope !== "all"}
            options={[
              { value: "all", label: "All apps" },
              ...visible.map((scope) => ({ value: scope, label: SCOPE_LABELS[scope] })),
            ]}
            selected={shown.scope}
            onSelect={(value) => navigate(withScope(shown, value as ActivityFilters["scope"]))}
          />
        )}
        <FilterMenu
          label="Person"
          value={personLabel}
          active={shown.person !== null}
          options={[{ value: "", label: "Anyone" }, ...people.map(({ id, label }) => ({ value: id, label }))]}
          selected={shown.person ?? ""}
          onSelect={(value) => navigate({ ...shown, person: value || null, since: null })}
        />
        {kinds.length > 0 && (
          <FilterMenu
            label="Action"
            value={shown.kind === "all" ? "All actions" : kindLabel(shown.kind)}
            active={shown.kind !== "all"}
            options={[
              { value: "all", label: "All actions" },
              ...kinds.map((kind) => ({ value: kind, label: kindLabel(kind) })),
            ]}
            selected={shown.kind}
            onSelect={(value) => navigate({ ...shown, kind: value as ActivityKind | "all", since: null })}
          />
        )}
        {filtered && (
          <Button variant="ghost" className="px-4" onClick={clear}>
            Clear
          </Button>
        )}
      </div>

      <div aria-busy={pending} className="space-y-8">
        {switching ? (
          <ActivityFeedSkeleton />
        ) : days.length === 0 ? (
          <EmptyActivity filtered={filtered} visible={visible} onClear={clear} />
        ) : (
          <>
            <ActivityFeed days={days} showScope={visible.length > 1 && shown.scope === "all"} />
            {capped && (
              <p className="text-sm text-muted-foreground">
                Showing the newest {MAX_ACTIVITY_EVENTS.toLocaleString("en-US")} events. Pick a person or action to
                see older ones.
              </p>
            )}
            {older && (
              <Button
                variant="outline"
                className="w-full @4xl/main:ml-62 @4xl/main:w-auto @4xl/main:px-8"
                disabled={loadingMore}
                onClick={() => navigate({ ...shown, since: older })}
              >
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** A filter as a pill that opens its choices. It stands out once something's picked. */
function FilterMenu({
  label,
  value,
  active,
  options,
  selected,
  onSelect,
}: {
  label: string;
  value: string;
  active: boolean;
  options: { value: string; label: string }[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  const [first, ...rest] = options;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={active ? "default" : "secondary"}
          className="max-w-full px-4"
          aria-label={`${label}: ${value}`}
        >
          <span className="truncate">{value}</span>
          <ChevronDownIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto max-w-[calc(100vw-2rem)] min-w-48">
        <DropdownMenuRadioGroup value={selected} onValueChange={onSelect}>
          <DropdownMenuRadioItem value={first.value}>
            {first.label}
          </DropdownMenuRadioItem>
          {rest.length > 0 && <DropdownMenuSeparator />}
          {rest.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <span className="truncate">{option.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const EMPTY_SCOPE_TEXT: Record<ActivityScope, string> = {
  site: "Changes to the site's posts, events, photos, and messages will show up here.",
  finances: "Anything done to a request shows up here.",
  platform: "Invites, role changes, and sign-ins show up here.",
};

function EmptyActivity({
  filtered,
  visible,
  onClear,
}: {
  filtered: boolean;
  visible: ActivityScope[];
  onClear: () => void;
}) {
  if (filtered) {
    return (
      <EmptyState id="activity-empty" title="Nothing matches these filters">
        <Button variant="outline" onClick={onClear}>
          Clear filters
        </Button>
      </EmptyState>
    );
  }
  return (
    <EmptyState
      id="activity-empty"
      title="No activity yet"
      text={visible.length === 1 ? EMPTY_SCOPE_TEXT[visible[0]] : "Changes leaders make show up here."}
    />
  );
}
