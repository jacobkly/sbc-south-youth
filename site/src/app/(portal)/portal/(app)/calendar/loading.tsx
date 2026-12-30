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
        <p className="text-sm text-muted-foreground">Turn off a Friday with no youth. The site’s calendar shows it right away.</p>
      </div>
      <Busy label="Loading" className="grid gap-12 space-y-0 @2xl/main:grid-cols-2 @2xl/main:gap-16 @5xl/main:grid-cols-3">
        {[0, 1, 2].map((month) => (
          <div key={month} className="space-y-4">
            <Skeleton className="h-8 w-32" />
            {[0, 1, 2, 3].map((night) => (
              <div key={night} className="flex min-h-12 items-center justify-between">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-11 rounded-full" />
              </div>
            ))}
          </div>
        ))}
      </Busy>
    </div>
  );
}
