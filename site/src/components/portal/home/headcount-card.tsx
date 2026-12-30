import { Suspense } from "react";
import { LinkRow } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { todayInLA } from "@/lib/dates";
import { latestText } from "@/lib/portal/attendance/headcount";
import { loadHeadcounts } from "@/lib/portal/attendance/queries";
import { reportPortalError } from "@/lib/portal/errors";

async function LatestCount() {
  let text: string;
  try {
    text = latestText(await loadHeadcounts(1), todayInLA());
  } catch (error) {
    await reportPortalError("Home attendance", error);
    text = "The latest count couldn't load.";
  }
  return <>{text}</>;
}

/** Attendance on Home, for the Attendance role and finance viewers, with the newest night's count. */
export function HomeHeadcount() {
  return (
    <li>
      <LinkRow
        href="/attendance"
        title="Attendance"
        detail={
          <Suspense fallback={<Skeleton className="mt-1 h-4 w-36" />}>
            <LatestCount />
          </Suspense>
        }
      />
    </li>
  );
}
