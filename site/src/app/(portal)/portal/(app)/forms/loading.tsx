import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function SignUpsLoading() {
  return (
    <div className="space-y-12">
      <SectionHeading quiet />
      <Busy
        label="Loading sign-ups"
        className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16 space-y-0"
      >
        {[3, 4].map((rows) => (
          <div key={rows} className="space-y-4">
            <Skeleton className="h-7 w-48" />
            <RowsSkeleton count={rows} />
          </div>
        ))}
      </Busy>
    </div>
  );
}
