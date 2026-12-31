import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function PrintListLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <BackLink fallbackHref="/events" fallbackLabel="Sign-ups" />
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-5 w-64 max-w-full" />
      </div>
      <Busy label="Loading the list">
        <RowsSkeleton count={5} />
      </Busy>
    </div>
  );
}
