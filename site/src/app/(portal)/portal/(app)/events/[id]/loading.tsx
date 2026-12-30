import { Busy, FieldsSkeleton } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when a site editor opens an event from Events.
export default function EventLoading() {
  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-2">
        <BackLink fallbackHref="/events" fallbackLabel="Events" />
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-6 w-64 max-w-full" />
      </div>
      <Busy label="Loading" className="space-y-7">
        <Skeleton className="h-8 w-40" />
        <FieldsSkeleton count={4} />
        <Skeleton className="h-13 w-32 rounded-full" />
      </Busy>
    </NarrowPage>
  );
}
