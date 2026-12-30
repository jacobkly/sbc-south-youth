"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { cn } from "cn";
import { TYPE_CHART_CONFIG } from "@/components/dashboard/chart-config";
import { Headline } from "@/components/money";
import { TrendIcon } from "@/components/trend";
import { TextToggle } from "@/components/ui/text-toggle";
import type { MoneyTotal, MoneyTotals } from "@/lib/dashboard/money";
import { sharePercent, trend, type PaidKind } from "@/lib/dashboard/summary";
import { periodLabel } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import { REQUEST_TYPE_LABELS } from "@/lib/requests/format";
import { REQUEST_TYPES, type RequestType } from "@/lib/requests/schema";

const KINDS: { value: PaidKind; label: string }[] = [
  { value: "month", label: "Month" },
  { value: "quarter", label: "Quarter" },
  { value: "year", label: "Year" },
];

const BEFORE: Record<PaidKind, string> = { month: "last month", quarter: "last quarter", year: "last year" };

type Shown = { money: MoneyTotals; kind: PaidKind; setKind: (kind: PaidKind) => void };

const ShownContext = createContext<Shown | null>(null);

function useShown(): Shown & { total: MoneyTotal } {
  const shown = useContext(ShownContext);
  if (!shown) throw new Error("This needs MoneyOverview around it.");
  return { ...shown, total: shown.money[shown.kind] };
}

/** Keeps the picked month, quarter, or year for the figure and what makes it up, which sit apart on the page. */
export function MoneyOverview({ money, children }: { money: MoneyTotals; children: ReactNode }) {
  const [kind, setKind] = useState<PaidKind>("year");
  return <ShownContext value={{ money, kind, setKind }}>{children}</ShownContext>;
}

function PeriodToggle({ className }: { className?: string }) {
  const { kind, setKind } = useShown();
  return <TextToggle label="Period" options={KINDS} value={kind} onChange={setKind} className={className} />;
}

/** How an amount compares with the same point in the period before. */
function Compared({ cents, earlier, short = false }: { cents: number; earlier: number; short?: boolean }) {
  const { kind } = useShown();
  const change = trend(cents, earlier);
  if (!change) return short ? null : <p>Nothing to compare with from {BEFORE[kind]}.</p>;

  const words =
    change.direction === "same"
      ? `About the same as this point ${BEFORE[kind]}`
      : `${change.direction === "up" ? "Up" : "Down"} ${change.percent}% from ${formatCents(earlier)} at this point ${BEFORE[kind]}`;
  return (
    <p className="flex items-center gap-1.5">
      <TrendIcon direction={change.direction} />
      {short ? (
        <>
          <span aria-hidden className="tabular-nums">
            {change.direction === "same" ? "Same" : `${change.percent}%`}
          </span>
          <span className="sr-only">{words}</span>
        </>
      ) : (
        <span>{words}</span>
      )}
    </p>
  );
}

/** Profit for the picked period: the number Home is about. */
export function ProfitFigure() {
  const { total } = useShown();
  return (
    <section aria-label="Profit">
      <div aria-live="polite">
        <Headline label={`Profit in ${periodLabel(total.period)}`} cents={total.profit}>
          <Compared cents={total.profit} earlier={total.before.profit} />
        </Headline>
      </div>
      <PeriodToggle className="mt-3" />
    </section>
  );
}

function Swatch({ type }: { type: RequestType }) {
  return (
    <span
      aria-hidden
      className="size-2.5 shrink-0 rounded-[3px]"
      style={{ backgroundColor: TYPE_CHART_CONFIG[type].color }}
    />
  );
}

/** Cafe and youth's share of an amount, as one bar. The lines under it have the numbers. */
function SplitBar({ parts }: { parts: Record<RequestType, number> }) {
  return (
    <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted">
      {REQUEST_TYPES.map((type) => (
        <span
          key={type}
          style={{ flexGrow: Math.max(0, parts[type]), backgroundColor: TYPE_CHART_CONFIG[type].color }}
        />
      ))}
    </div>
  );
}

function Line({ label, cents, share }: { label: ReactNode; cents: number; share?: string }) {
  return (
    <div className="flex items-baseline gap-3">
      <dt className="flex min-w-0 flex-1 items-center gap-2 text-muted-foreground">{label}</dt>
      {share && <dd className="text-muted-foreground tabular-nums">{share}</dd>}
      <dd className="font-medium tabular-nums">{formatCents(cents)}</dd>
    </div>
  );
}

function Side({
  title,
  cents,
  earlier,
  empty,
  children,
}: {
  title: string;
  cents: number;
  earlier: number;
  /** What to say when there's nothing. */
  empty: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-muted-foreground">{title}</h3>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p className="text-3xl font-semibold tracking-tight tabular-nums">{formatCents(cents)}</p>
          <div className="text-muted-foreground">
            <Compared short cents={cents} earlier={earlier} />
          </div>
        </div>
      </div>
      {cents === 0 ? <p className="text-muted-foreground">{empty}</p> : children}
    </div>
  );
}

/** What makes up the picked period's income and expenses, plus cafe profit. */
export function MoneyBreakdown() {
  const { total } = useShown();
  const { income, expenses, expensesByType, before, paidBack, cafeProfit, profit } = total;
  const cafeIncome = income.total - income.youth;

  return (
    <section aria-labelledby="in-and-out" className="space-y-6">
      <h2 id="in-and-out" className="section-title">
        In and out
      </h2>

      <div className="grid gap-x-14 gap-y-9 @2xl/main:grid-cols-2">
        <Side title="Income" cents={income.total} earlier={before.income} empty="Nothing in yet.">
          <SplitBar parts={{ cafe: cafeIncome, youth: income.youth }} />
          <dl className="space-y-2">
            <Line
              label={
                <>
                  <Swatch type="youth" />
                  Tithes and events
                </>
              }
              cents={income.youth}
            />
            <Line
              label={
                <>
                  <Swatch type="cafe" />
                  Cafe, from Square
                </>
              }
              cents={income.square}
            />
            {income.discounts > 0 && (
              <Line
                label={
                  <>
                    <Swatch type="cafe" />
                    Cafe discounts
                  </>
                }
                cents={income.discounts}
              />
            )}
            {income.giftCards > 0 && (
              <Line
                label={
                  <>
                    <Swatch type="cafe" />
                    Cafe gift cards
                  </>
                }
                cents={income.giftCards}
              />
            )}
          </dl>
        </Side>

        <Side title="Expenses" cents={expenses} earlier={before.expenses} empty="Nothing paid yet.">
          <SplitBar parts={expensesByType} />
          <dl className="space-y-2">
            {REQUEST_TYPES.map((type) => (
              <Line
                key={type}
                label={
                  <>
                    <Swatch type={type} />
                    {REQUEST_TYPE_LABELS[type]}
                  </>
                }
                share={sharePercent(expensesByType[type], expenses)}
                cents={expensesByType[type]}
              />
            ))}
          </dl>
        </Side>
      </div>

      <div className="space-y-2">
        <dl>
          <div className="flex items-baseline justify-between gap-4 border-t pt-4">
            <dt>
              Cafe profit
              <span className="block text-sm text-muted-foreground">
                {cafeProfit < 0 ? "Cafe costs are ahead of sales" : "Cafe income minus cafe costs"}
              </span>
            </dt>
            <dd className={cn("text-xl font-semibold tabular-nums", cafeProfit < 0 && "text-destructive")}>
              {formatCents(cafeProfit)}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">
          {profit < 0 && "More was spent than came in. "}
          Expenses use the date paid. Cafe profit matches the Income page, which uses the purchase date for costs.
          {paidBack > 0 &&
            ` The church paid back ${formatCents(paidBack)} of discounts, which income already counts.`}
        </p>
      </div>
    </section>
  );
}
