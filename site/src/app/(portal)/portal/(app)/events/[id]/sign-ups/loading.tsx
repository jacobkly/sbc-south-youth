import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function EventSignUpsLoading() {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref="/events" fallbackLabel="Events" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-64 max-w-full" />
      </div>
      <Busy label="Loading people" className="space-y-6">
        <Skeleton className="h-11 w-full @3xl/main:w-96" />
        <RowsSkeleton count={5} />
      </Busy>
    </div>
  );
}
