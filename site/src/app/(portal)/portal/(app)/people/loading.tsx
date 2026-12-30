import { Busy } from "@/components/portal/loading/page-skeletons";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when an owner opens People from another portal page.
export default function PeopleLoading() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <SectionHeading />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
      <Busy label="Loading people" className="space-y-1">
        <Skeleton className="mb-5 h-11 w-64 max-w-full" />
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex min-h-16 items-center gap-4 py-3">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        ))}
      </Busy>
    </div>
  );
}
