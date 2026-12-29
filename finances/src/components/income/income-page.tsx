"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { CafeImportButton } from "@/components/income/cafe-import";
import { CafeMonthSummary, CafeWeekList } from "@/components/income/cafe-income";
import { CafePaybacks, CafePaybackSheet } from "@/components/income/cafe-paybacks";
import { CafeWeekSheet } from "@/components/income/cafe-week-sheet";
import { SquareHelp } from "@/components/income/square-help";
import { YouthIncomeSheet } from "@/components/income/youth-income-sheet";
import { YouthEntryList, YouthMonthSummary } from "@/components/income/youth-income";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { IsoDate, MonthPeriod } from "@/lib/dates";
import { discountQuarters, type CafeCost, type CafePayback, type CafeTotals, type CafeWeek } from "@/lib/income/cafe";
import { incomeHref, type IncomeTab } from "@/lib/income/view";
import type { YouthEntry, YouthSummary } from "@/lib/income/stats";
import { defaultWeekEnding } from "@/lib/income/weeks";

/** Just its icon on a phone, so it fits beside the tabs. */
const PHONE_ICON = "px-4 @max-2xl/main:w-11 @max-2xl/main:px-0 @max-2xl/main:[&>span]:sr-only";

/** This month beside every entry on a wide screen, and above it on a phone. */
const COLUMNS = "grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:gap-x-16";

/**
 * Money coming in, in two tabs that match the request types. The tab lives in
 * the URL, so coming back to the page keeps it.
 */
export function IncomePage({
  tab,
  canEdit,
  today,
  month,
  youthEntries,
  youthMonth,
  cafeWeeks,
  cafeCosts,
  cafeMonth,
  cafePaybacks,
}: {
  tab: IncomeTab;
  canEdit: boolean;
  today: IsoDate;
  /** The month the summaries cover: this one. */
  month: MonthPeriod;
  youthEntries: YouthEntry[];
  youthMonth: YouthSummary;
  /** Newest first. */
  cafeWeeks: CafeWeek[];
  /** The cafe requests that count against sales, back to the oldest week's month. */
  cafeCosts: CafeCost[];
  cafeMonth: CafeTotals;
  /** The church's paybacks for cafe discounts. */
  cafePaybacks: CafePayback[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(tab);
  const [youthEntry, setYouthEntry] = useState<YouthEntry | "new" | null>(null);
  const [cafeWeek, setCafeWeek] = useState<IsoDate | null>(null);
  const [payback, setPayback] = useState<CafePayback | "new" | null>(null);
  const addCafeWeek = () => setCafeWeek(defaultWeekEnding(today));
  const quarters = discountQuarters(cafeWeeks, cafePaybacks);

  function showTab(next: IncomeTab) {
    startTransition(() => {
      setShown(next);
      router.replace(incomeHref(next), { scroll: false });
    });
  }

  return (
    <>
      <h1 className="sr-only">Income</h1>
      <Tabs value={shown} onValueChange={(value) => showTab(value as IncomeTab)} className="gap-8 @4xl/main:gap-12">
        <div className="flex items-center justify-between gap-3">
          <TabsList className="mr-0 pr-1 sm:mr-0">
            <TabsTrigger value="youth">Youth</TabsTrigger>
            <TabsTrigger value="cafe">Cafe</TabsTrigger>
          </TabsList>
          {canEdit && (
            <div className="flex items-center gap-1.5">
              {shown === "cafe" && cafeWeeks.length > 0 && (
                <>
                  <SquareHelp className="size-11" />
                  <CafeImportButton weeks={cafeWeeks} today={today} className={PHONE_ICON} />
                </>
              )}
              <Button className="px-4" onClick={shown === "youth" ? () => setYouthEntry("new") : addCafeWeek}>
                <PlusIcon />
                Add<span className="sr-only">{shown === "youth" ? " youth income" : " cafe week"}</span>
              </Button>
            </div>
          )}
        </div>
        <TabsContent value="youth" className={COLUMNS}>
          <YouthMonthSummary month={month} summary={youthMonth} />
          <YouthEntryList
            entries={youthEntries}
            today={today}
            onOpen={canEdit ? setYouthEntry : undefined}
            onAdd={canEdit ? () => setYouthEntry("new") : undefined}
          />
        </TabsContent>
        <TabsContent value="cafe" className={COLUMNS}>
          <div className="min-w-0 space-y-12 @4xl/main:space-y-16">
            <CafeMonthSummary month={month} totals={cafeMonth} />
            <CafePaybacks
              quarters={quarters}
              today={today}
              onRecord={canEdit ? () => setPayback("new") : undefined}
              onOpen={canEdit ? setPayback : undefined}
            />
          </div>
          <CafeWeekList
            weeks={cafeWeeks}
            costs={cafeCosts}
            paybacks={cafePaybacks}
            quarters={quarters}
            today={today}
            onOpen={canEdit ? (week) => setCafeWeek(week.week_ending) : undefined}
            onAdd={canEdit ? addCafeWeek : undefined}
            importButton={
              canEdit && (
                <div className="flex items-center gap-1">
                  <CafeImportButton weeks={cafeWeeks} today={today} label="Import from Square" className="h-11 px-5" />
                  <SquareHelp className="size-11" />
                </div>
              )
            }
          />
        </TabsContent>
      </Tabs>

      {canEdit && <YouthIncomeSheet entry={youthEntry} onClose={() => setYouthEntry(null)} />}
      {canEdit && (
        <CafeWeekSheet weekEnding={cafeWeek} weeks={cafeWeeks} today={today} onClose={() => setCafeWeek(null)} />
      )}
      {canEdit && (
        <CafePaybackSheet payback={payback} quarters={quarters} today={today} onClose={() => setPayback(null)} />
      )}
    </>
  );
}
