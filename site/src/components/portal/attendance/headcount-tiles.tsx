import { formatWeekdayDate, type IsoDate } from "@/lib/dates";
import { changeText, leftOutText, type HeadcountSummary } from "@/lib/portal/attendance/headcount";

const NO_REGULAR = "No regular nights yet";

/** A number, or a dash when there's none because every night was a combined event. */
function Total({ total }: { total: number | undefined }) {
  if (total !== undefined) return total;
  return (
    <>
      <span aria-hidden>–</span>
      <span className="sr-only">None</span>
    </>
  );
}

/**
 * The numbers at the top of Attendance: the latest night, the recent average,
 * and the most ever. The average and the most leave out combined events.
 */
export function HeadcountTiles({ summary, today }: { summary: HeadcountSummary; today: IsoDate }) {
  const { latest, average, highest } = summary;
  const leftOut = leftOutText(summary.combined);
  const change = changeText(summary, today);
  const others = [
    {
      label: "Average",
      total: average?.total,
      note: !average ? NO_REGULAR : average.nights === 1 ? "From 1 night" : `Last ${average.nights} nights`,
    },
    {
      label: "Most",
      total: highest?.total,
      note: highest ? formatWeekdayDate(highest.night, today) : NO_REGULAR,
    },
  ];

  return (
    <section aria-labelledby="summary-heading" className="space-y-6">
      <h2 id="summary-heading" className="sr-only">
        Summary
      </h2>
      <dl className="space-y-8">
        <div>
          <dt className="text-muted-foreground">{formatWeekdayDate(latest.night, today)}</dt>
          <dd className="mt-1 font-heading text-[3.75rem] leading-none font-semibold tracking-tight tabular-nums @4xl/main:text-[5.25rem]">
            {latest.total}
            <span className="sr-only"> came</span>
          </dd>
          {change && <dd className="mt-3 text-muted-foreground">{change}</dd>}
        </div>
        <div className="grid grid-cols-2 gap-6">
          {others.map(({ label, total, note }) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 font-heading text-2xl font-semibold tabular-nums">
                <Total total={total} />
              </dd>
              <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>
            </div>
          ))}
        </div>
      </dl>
      {leftOut && <p className="text-sm text-muted-foreground">{leftOut}</p>}
    </section>
  );
}
