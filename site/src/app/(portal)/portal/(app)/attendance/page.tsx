import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TriangleAlertIcon } from "lucide-react";
import { HeadcountForm } from "@/components/portal/attendance/headcount-form";
import { HeadcountList } from "@/components/portal/attendance/headcount-list";
import { HeadcountTiles } from "@/components/portal/attendance/headcount-tiles";
import { EmptyState } from "@/components/portal/empty-state";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Alert, AlertDescription } from "@/components/portal/ui/alert";
import { todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { recentFridays, summarize } from "@/lib/portal/attendance/headcount";
import { loadHeadcounts } from "@/lib/portal/attendance/queries";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { findNightsOff } from "@/lib/portal/calendar/queries";
import { hasRole } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Attendance",
};

export default async function AttendancePage() {
  // The Attendance role, finance viewers, and owners. RLS keeps everyone else from reading headcounts anyway.
  const me = await getCurrentUser();
  if (!me || !hasRole(me.roles, "attendance", "finance_viewer")) notFound();

  const canEdit = hasRole(me.roles, "attendance");
  const readOnly = readPortalEnv().appEnv === "staging";
  const today = todayInLA();
  const [counts, off] = await Promise.all([loadHeadcounts(), canEdit ? findNightsOff(recentFridays(today)) : []]);
  const summary = summarize(counts);

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <SectionHeading quiet />
        <p className="text-muted-foreground">How many came to youth each week, leaders included.</p>
      </div>

      {canEdit && readOnly && (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>
            This is the staging copy of the portal, so it can&apos;t change headcounts. Use the real portal to add
            them.
          </AlertDescription>
        </Alert>
      )}

      {/* On a PC, adding a night and the totals on the left, and every night on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @4xl/main:gap-x-16">
        {(canEdit || summary) && (
          <div className="space-y-12">
            {canEdit && <HeadcountForm counts={counts} off={off} today={today} readOnly={readOnly} />}
            {summary && <HeadcountTiles summary={summary} today={today} />}
          </div>
        )}

        {summary ? (
          <HeadcountList counts={counts} today={today} canEdit={canEdit} readOnly={readOnly} />
        ) : (
          <EmptyState
            id="empty-heading"
            title="No nights counted yet"
            text={
              canEdit
                ? "Once you add the first night, each one shows here, newest first."
                : "Once someone with Attendance adds a night's count, it shows here."
            }
            className="pt-0"
          />
        )}
      </div>
    </div>
  );
}
