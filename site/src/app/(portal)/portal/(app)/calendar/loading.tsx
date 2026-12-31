import { Busy } from "@/components/portal/loading/page-skeletons";
import { EventKinds } from "@/components/portal/events/event-kinds";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when a site editor opens Calendar.
export default function CalendarLoading() {
  return (
    <div className="space-y-8">
      <SectionHeading quiet />
      <div className="space-y-2">
        <EventKinds current="/calendar" />
        <p className="text-sm text-muted-foreground">Pick a day, or a first and last day.</p>
      </div>
      <Busy
        label="Loading"
        className="grid grid-cols-[minmax(0,1fr)] gap-10 space-y-0 @5xl/main:grid-cols-[minmax(0,1fr)_21rem] @5xl/main:gap-12"
      >
        <div className="space-y-3">
          <Skeleton className="my-1.5 h-8 w-40" />
          <div className="grid grid-cols-7 gap-1 pt-7 @2xl/main:gap-1.5">
            {Array.from({ length: 35 }, (_, day) => (
              <Skeleton key={day} className="h-14 rounded-lg @2xl/main:h-24" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-12" />
          <Skeleton className="h-11 rounded-full" />
        </div>
      </Busy>
    </div>
  );
}
