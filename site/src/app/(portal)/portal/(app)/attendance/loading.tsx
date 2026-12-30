import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone opens Attendance from another portal page.
export default function AttendanceLoading() {
  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <SectionHeading quiet />
        <p className="text-muted-foreground">How many came to youth each week, leaders included.</p>
      </div>
      <Busy
        label="Loading headcounts"
        className="grid grid-cols-[minmax(0,1fr)] gap-12 space-y-0 @4xl/main:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @4xl/main:gap-x-16"
      >
        <div className="space-y-7">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-13 w-full rounded-full" />
        </div>
        <RowsSkeleton count={6} />
      </Busy>
    </div>
  );
}
