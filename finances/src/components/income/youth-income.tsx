import { PlusIcon } from "lucide-react";
import { MonthFold, YearFold } from "@/components/income/fold";
import { IncomeRow } from "@/components/income/row";
import { plural, Stat, Stats } from "@/components/income/stat";
import { Headline } from "@/components/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatListDate, monthName, periodLabel, type IsoDate, type MonthPeriod } from "@/lib/dates";
import { incomeMethodLabel, YOUTH_INCOME_KIND_LABELS } from "@/lib/income/schema";
import {
  groupByMonth,
  groupMonthsByYear,
  youthSummary,
  type YouthEntry,
  type YouthSummary,
} from "@/lib/income/stats";
import { formatCents } from "@/lib/money";

/** This month's youth income, and the tithes and events in it. */
export function YouthMonthSummary({ month, summary }: { month: MonthPeriod; summary: YouthSummary }) {
  const { tithes, events } = summary;
  return (
    <section aria-label="This month" className="space-y-6 @4xl/main:space-y-10">
      <Headline label={`Youth income in ${periodLabel(month)}`} cents={summary.total}>
        <p>Tithes and events</p>
      </Headline>
      <Stats>
        <Stat label="Tithes" value={formatCents(tithes.total)} note={plural(tithes.count, "tithe", "tithes")} />
        <Stat
          label="Average tithe"
          value={tithes.average === null ? "—" : formatCents(tithes.average)}
          note={tithes.median === null ? "No tithes yet" : `Middle tithe ${formatCents(tithes.median)}`}
        />
        <Stat label="Events" value={formatCents(events.total)} note={plural(events.count, "event", "events")} />
      </Stats>
      <p className="text-sm text-muted-foreground">
        Stats are per tithe, not per person. Who gave is never recorded.
      </p>
    </section>
  );
}

/**
 * Youth entries by year and month, newest first. The newest year and its
 * newest month start open. Owners tap an entry to edit it. Viewers see the same
 * list with nothing to tap.
 */
export function YouthEntryList({
  entries,
  today,
  onOpen,
  onAdd,
}: {
  entries: YouthEntry[];
  today: IsoDate;
  /** Opens an entry to edit. Left out for viewers. */
  onOpen?: (entry: YouthEntry) => void;
  /** Starts a new entry. Left out for viewers. */
  onAdd?: () => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="space-y-3 py-14 text-center text-muted-foreground">
        <p>No youth income yet.</p>
        {onAdd && (
          <Button onClick={onAdd}>
            <PlusIcon />
            Add the first tithe
          </Button>
        )}
      </div>
    );
  }

  /** How many entries, and the tithes and events behind a total. */
  function foldLines(foldEntries: YouthEntry[]) {
    const { total, tithes, events } = youthSummary(foldEntries);
    return {
      note: plural(tithes.count + events.count, "entry", "entries"),
      total: formatCents(total),
      detail: `Tithes ${formatCents(tithes.total)} · Events ${formatCents(events.total)}`,
    };
  }

  return (
    <section aria-labelledby="youth-entries-heading">
      <h2 id="youth-entries-heading" className="section-title pb-2">
        Tithes and events
      </h2>
      <div className="divide-y">
        {groupMonthsByYear(groupByMonth(entries)).map(({ year, months }, yearIndex) => (
          <YearFold
            key={year}
            title={String(year)}
            defaultOpen={yearIndex === 0}
            {...foldLines(months.flatMap((month) => month.entries))}
          >
            {months.map(({ period, entries: monthEntries }, monthIndex) => (
              <MonthFold
                key={period.month}
                title={monthName(period)}
                defaultOpen={yearIndex === 0 && monthIndex === 0}
                {...foldLines(monthEntries)}
              >
                <ul>
                  {monthEntries.map((entry) => (
                    <li key={entry.id}>
                      <EntryRow entry={entry} today={today} onOpen={onOpen} />
                    </li>
                  ))}
                </ul>
              </MonthFold>
            ))}
          </YearFold>
        ))}
      </div>
    </section>
  );
}

function EntryRow({
  entry,
  today,
  onOpen,
}: {
  entry: YouthEntry;
  today: IsoDate;
  onOpen?: (entry: YouthEntry) => void;
}) {
  const isEvent = entry.kind === "event";
  return (
    <IncomeRow className="min-h-16 py-2" onOpen={onOpen && (() => onOpen(entry))}>
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold">
            {isEvent ? (entry.event_name ?? YOUTH_INCOME_KIND_LABELS.event) : YOUTH_INCOME_KIND_LABELS.tithe}
          </span>
          {isEvent && entry.event_name && <Badge variant="secondary">Event</Badge>}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {formatListDate(entry.received_on, today)} · {incomeMethodLabel(entry.method)}
        </p>
      </div>
      <span className="shrink-0 text-right font-semibold tabular-nums">{formatCents(entry.amount_cents)}</span>
    </IncomeRow>
  );
}
