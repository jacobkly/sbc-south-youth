import { Suspense } from "react";
import { LinkRow } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { todayInLA } from "@/lib/dates";
import { latestText, missingText, nightsMissing, recentFridays } from "@/lib/portal/attendance/headcount";
import { loadHeadcounts } from "@/lib/portal/attendance/queries";
import { findNightsOff } from "@/lib/portal/calendar/queries";
import { reportPortalError } from "@/lib/portal/errors";

/** For someone who enters counts, which Fridays still need one. For everyone else, and once none do, the latest. */
async function LatestCount({ canEdit }: { canEdit: boolean }) {
  const today = todayInLA();
  let text: string;
  let missing: string | null = null;
  try {
    const [counts, off] = await Promise.all([
      loadHeadcounts(canEdit ? undefined : 1),
      canEdit ? findNightsOff(recentFridays(today)) : [],
    ]);
    const nights = counts.map(({ night }) => night);
    if (canEdit) missing = missingText(nightsMissing(today, nights, off), today);
    text = latestText(counts, today);
  } catch (error) {
    await reportPortalError("Home attendance", error);
    text = "The latest count couldn't load.";
  }
  if (missing) return <span className="font-medium text-info">{missing}</span>;
  return <>{text}</>;
}

/** Attendance on Home, for the Attendance role and finance viewers, with a missing count or the newest one. */
export function HomeHeadcount({ canEdit }: { canEdit: boolean }) {
  return (
    <li>
      <LinkRow
        href="/attendance"
        title="Attendance"
        detail={
          <Suspense fallback={<Skeleton className="mt-1 h-4 w-36" />}>
            <LatestCount canEdit={canEdit} />
          </Suspense>
        }
      />
    </li>
  );
}
