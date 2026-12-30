import type { Metadata } from "next";
import Link from "next/link";
import { FileSpreadsheetIcon, PlusIcon } from "lucide-react";
import { LatestRequests } from "@/components/dashboard/latest-requests";
import { MoneyBreakdown, MoneyOverview, ProfitFigure } from "@/components/dashboard/money-overview";
import { MonthlyChart } from "@/components/dashboard/monthly-chart";
import { NeedsAction } from "@/components/dashboard/needs-action";
import { StorageMeter } from "@/components/dashboard/storage-meter";
import { TopPayees } from "@/components/dashboard/top-payees";
import { Button } from "@/components/ui/button";
import { getCurrentUser, getCurrentUserId } from "@/lib/auth/current-user";
import { loadDashboard } from "@/lib/dashboard/summary";
import { todayInLA } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomePage() {
  const [supabase, userId] = await Promise.all([createClient(), getCurrentUserId()]);
  // The loaders throw on failure, and admin/error.tsx handles it.
  const [user, summary] = await Promise.all([getCurrentUser(), loadDashboard(supabase, todayInLA(), userId)]);
  const canEdit = user?.role === "admin";

  if (!summary.hasRequests) {
    return (
      <div className="space-y-6 py-10">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">No requests yet</h1>
          <p className="text-muted-foreground">Totals and charts show up here once you enter requests.</p>
        </div>
        {canEdit && (
          <div className="flex flex-col gap-3 @lg/main:flex-row">
            <Button asChild>
              <Link href="/admin/requests/new">
                <PlusIcon aria-hidden />
                Enter the first request
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/settings/import">
                <FileSpreadsheetIcon aria-hidden />
                Import a spreadsheet
              </Link>
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <MoneyOverview money={summary.money}>
      <h1 className="sr-only">Home</h1>
      {/*
       * On a phone: profit, what's waiting, then the detail. On a PC the
       * second and fourth parts sit in a narrower column on the right. The
       * last row is flexible, so a taller column stretches only that row. The
       * space between parts is padding there, since a row gap would count twice
       * around an empty second row.
       */}
      <div className="grid grid-cols-1 gap-y-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:grid-rows-[auto_auto_1fr] @4xl/main:gap-x-16 @4xl/main:gap-y-0">
        <div className="@4xl/main:col-start-1">
          <ProfitFigure />
        </div>
        <div className="@4xl/main:col-start-2 @4xl/main:row-span-2 @4xl/main:row-start-1">
          <NeedsAction summary={summary} />
        </div>
        <div className="space-y-12 @4xl/main:col-start-1 @4xl/main:row-span-2 @4xl/main:row-start-2 @4xl/main:space-y-14 @4xl/main:pt-14">
          <MoneyBreakdown />
          <MonthlyChart months={summary.moneyByMonth} />
        </div>
        <div className="space-y-12 @4xl/main:col-start-2 @4xl/main:row-start-3 @4xl/main:pt-14">
          <LatestRequests rows={summary.latest} />
          <TopPayees payees={summary.topPayees} period={summary.paid.year.period} activePayees={summary.activePayees} />
          <StorageMeter bytes={summary.storageBytes} />
        </div>
      </div>
    </MoneyOverview>
  );
}
