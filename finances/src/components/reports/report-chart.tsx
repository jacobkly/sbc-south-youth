"use client";

import type { ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Bar, CartesianGrid, ComposedChart, Line, Text, XAxis, YAxis, type XAxisTickContentProps } from "recharts";
import { TYPE_CHART_CONFIG } from "@/components/dashboard/chart-config";
import {
  ChartContainer,
  ChartLegend,
  type ChartConfig,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { formatCents } from "@/lib/money";
import { REQUEST_TYPE_LABELS } from "@/lib/requests/format";
import { REQUEST_TYPES, type RequestType } from "@/lib/requests/schema";
import { beforeBucketLabel } from "@/lib/reports/comparison";
import { bucketLabel, bucketTick, type BeforeBucket, type Timeline, type TimelineUnit } from "@/lib/reports/timeline";

/** Axis amounts, e.g. "$1.2K". */
export const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const UNIT_COLUMNS: Record<TimelineUnit, string> = {
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
};

/** Roughly how wide each unit's axis label is, in pixels, with room around it. */
const TICK_WIDTHS: Record<TimelineUnit, number> = { day: 22, week: 50, month: 30, year: 36 };

/** Every how many bars a label can go, fewest first, so skipped labels still land evenly. */
const TICK_STEPS: Record<TimelineUnit, number[]> = {
  day: [1, 2, 7],
  week: [1, 2, 3, 4],
  month: [1, 3, 6],
  year: [1, 2, 5, 10],
};

/** A month's initial is about this wide, like the dashboard chart. */
const INITIAL_WIDTH = 12;

/** A short dashed line, for the period before in the legend and tooltip. */
export function DashedLineIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden>
      <line x1="0" y1="6" x2="12" y2="6" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
    </svg>
  );
}

/** Cafe and youth bars, plus a gray dashed line for the period before. */
const CHART_CONFIG = {
  ...TYPE_CHART_CONFIG,
  before: { label: "Period before", color: "var(--muted-foreground)", icon: DashedLineIcon },
} satisfies ChartConfig;

type ChartRow = {
  key: string;
  tick: string;
  label: string;
  total: number;
  /** What was spent in the matching stretch of the period before, or null past its end. */
  before: number | null;
  beforeLabel: string | null;
} & Record<RequestType, number>;

/** What the bars count: expenses, or every request when all statuses are showing. */
export type ChartNoun = "Expenses" | "Requests";

/** The period before, lined up with the bars. */
export type ChartBefore = { label: string; buckets: BeforeBucket[] };

/** Around every report chart's plot. */
export const CHART_MARGIN = { top: 4, right: 8, bottom: 0, left: 0 };

/**
 * Labels as many bars as fit. Months fall back to initials first, like the
 * iPhone Health app, and every unit then skips bars in even steps.
 */
export function BucketTick({ x, y, payload, index, width, visibleTicksCount, unit }: XAxisTickContentProps & { unit: TimelineUnit }) {
  const room = Number(width) / visibleTicksCount;
  const name = String(payload.value);
  const initials = unit === "month" && room < TICK_WIDTHS.month;
  const needed = initials ? INITIAL_WIDTH : TICK_WIDTHS[unit];
  const steps = TICK_STEPS[unit];
  const step = steps.find((each) => each * room >= needed) ?? steps[steps.length - 1];
  if (index % step !== 0) return null;
  // On narrow bars, centering the last label would cut it off at the edge.
  const atEdge = !initials && index === visibleTicksCount - 1 && room / 2 + CHART_MARGIN.right < needed / 2;
  return (
    <Text
      x={atEdge ? Number(x) + room / 2 + CHART_MARGIN.right : x}
      y={y}
      textAnchor={atEdge ? "end" : "middle"}
      verticalAnchor="start"
      className="fill-muted-foreground"
    >
      {initials ? name.charAt(0) : name}
    </Text>
  );
}

/**
 * The report's requests over its period, stacked by cafe and youth. Bars
 * are days, weeks, months, or years, depending on how long the period is.
 * A dashed line shows the period before, when it had requests.
 */
export function ReportChart({
  timeline,
  before,
  noun,
}: {
  timeline: Timeline;
  before: ChartBefore | null;
  noun: ChartNoun;
}) {
  const { unit, buckets } = timeline;
  const rows: ChartRow[] = buckets.map((bucket, index) => {
    const earlier = before?.buckets[index] ?? null;
    return {
      key: bucket.start,
      tick: bucketTick(bucket, unit),
      label: bucketLabel(bucket, unit),
      total: bucket.cents,
      before: earlier && earlier.cents,
      beforeLabel: earlier && beforeBucketLabel(earlier, unit),
      ...bucket.byType,
    };
  });
  const busiest = rows.reduce((most, row) => (row.total > most.total ? row : most), rows[0]);
  const filled = rows.filter((row) => row.total > 0 || (row.before ?? 0) > 0);
  const title = `${noun} by ${unit}`;

  return (
    <section aria-labelledby="report-chart-heading" className="space-y-5">
      <div>
        <h2 id="report-chart-heading" className="section-title">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">
          Most {noun === "Expenses" ? "spent" : "requested"}: {busiest.label}, {formatCents(busiest.total)}
        </p>
      </div>
      <div>
        {/* Pointer and touch only. "Show the numbers" has the same data for everyone. */}
        <div aria-hidden className="pt-2">
          <ChartContainer config={CHART_CONFIG} className="aspect-auto h-56 w-full @4xl/main:h-80">
            <ComposedChart data={rows} accessibilityLayer={false} margin={CHART_MARGIN}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="tick"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                interval={0}
                tick={(props: XAxisTickContentProps) => <BucketTick {...props} unit={unit} />}
              />
              <YAxis
                width="auto"
                tickLine={false}
                axisLine={false}
                tickCount={4}
                tick={{ className: "fill-muted-foreground" }}
                tickFormatter={(cents: number) => compactUsd.format(cents / 100)}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="min-w-44"
                    labelFormatter={(_, payload) => {
                      const row = payload[0]?.payload as ChartRow | undefined;
                      return (
                        row && (
                          <span className="flex justify-between gap-4">
                            {row.label}
                            <span className="tabular-nums">{formatCents(row.total)}</span>
                          </span>
                        )
                      );
                    }}
                    formatter={(value, name, item) => {
                      const earlier = name === "before";
                      return (
                        <>
                          {earlier ? (
                            <DashedLineIcon />
                          ) : (
                            <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: item.color }} />
                          )}
                          <span className="flex flex-1 justify-between gap-4 leading-none">
                            <span className="text-muted-foreground">
                              {earlier ? (item.payload as ChartRow).beforeLabel : REQUEST_TYPE_LABELS[name as RequestType]}
                            </span>
                            <span className="font-medium text-foreground tabular-nums">{formatCents(Number(value))}</span>
                          </span>
                        </>
                      );
                    }}
                  />
                }
              />
              {/* In the order drawn, so the period before comes after cafe and youth. */}
              <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
              {REQUEST_TYPES.map((type) => (
                <Bar key={type} dataKey={type} stackId="report" fill={`var(--color-${type})`} />
              ))}
              {before && (
                <Line
                  dataKey="before"
                  stroke="var(--color-before)"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={false}
                  connectNulls={false}
                />
              )}
            </ComposedChart>
          </ChartContainer>
        </div>

        <ChartNumbers>
          <table className="w-full text-sm tabular-nums">
            <caption className="sr-only">
              {title}, oldest first.{" "}
              {before
                ? `Only ${unit}s with requests in either period are listed. Before is the matching stretch of ${before.label}.`
                : `Only ${unit}s with requests are listed.`}
            </caption>
            <thead>
              <tr className="text-muted-foreground">
                <th scope="col" className="px-2 py-2 text-left font-normal">
                  {UNIT_COLUMNS[unit]}
                </th>
                {REQUEST_TYPES.map((type) => (
                  <th key={type} scope="col" className="px-2 py-2 text-right font-normal">
                    {REQUEST_TYPE_LABELS[type]}
                  </th>
                ))}
                <th scope="col" className="px-2 py-2 text-right font-normal">
                  Total
                </th>
                {before && (
                  <th scope="col" className="px-2 py-2 text-right font-normal">
                    Before
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y">
              {filled.map((row) => (
                <tr key={row.key}>
                  <th scope="row" className="px-2 py-2 text-left font-normal whitespace-nowrap">
                    {row.label}
                  </th>
                  {REQUEST_TYPES.map((type) => (
                    <td key={type} className="px-2 py-2 text-right">
                      {formatCents(row[type])}
                    </td>
                  ))}
                  <td className="px-2 py-2 text-right font-medium">{formatCents(row.total)}</td>
                  {before && (
                    <td className="px-2 py-2 text-right text-muted-foreground">
                      {row.before === null ? <NoValue /> : formatCents(row.before)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </ChartNumbers>
      </div>
    </section>
  );
}

/** An empty cell in a chart's numbers: a dash on screen, "None" to a screen reader. */
export function NoValue() {
  return (
    <>
      <span aria-hidden>—</span>
      <span className="sr-only">None</span>
    </>
  );
}

/**
 * A chart's numbers as a table, closed until opened. The chart is hidden from
 * screen readers, so this is how they get its data.
 */
export function ChartNumbers({ children }: { children: ReactNode }) {
  return (
    <details className="group mt-2">
      <summary className="cursor-pointer list-none w-fit rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="flex h-11 items-center gap-2">
          Show the numbers
          <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" aria-hidden />
        </span>
      </summary>
      <div className="-mx-2 overflow-x-auto pb-2">{children}</div>
    </details>
  );
}
