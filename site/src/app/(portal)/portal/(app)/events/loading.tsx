import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when a site editor opens Events.
export default function EventsLoading() {
  return (
    <div className="space-y-6">
      <SectionHeading quiet />
      <Busy label="Loading" className="space-y-12">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(21rem,1fr)] @5xl/main:gap-12">
          <div className="space-y-3">
            <Skeleton className="my-1.5 h-8 w-40" />
            <div className="grid grid-cols-7 gap-1 pt-7 @2xl/main:gap-1.5">
              {Array.from({ length: 35 }, (_, day) => (
                <Skeleton key={day} className="h-14 rounded-lg @2xl/main:h-24 @7xl/main:h-32" />
              ))}
            </div>
          </div>
          <div className="space-y-4 @5xl/main:rounded-2xl @5xl/main:bg-card @5xl/main:p-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-12" />
            <Skeleton className="h-11 rounded-full" />
          </div>
        </div>
        <div className="grid gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-16">
          {[0, 1].map((group) => (
            <div key={group} className="space-y-4">
              <Skeleton className="h-8 w-40" />
              <RowsSkeleton count={3} />
            </div>
          ))}
        </div>
      </Busy>
    </div>
  );
}
