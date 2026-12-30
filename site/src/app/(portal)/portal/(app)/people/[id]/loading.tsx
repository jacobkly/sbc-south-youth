import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when an owner opens someone from People.
export default function PersonLoading() {
  return (
    <NarrowPage className="space-y-6">
      <BackLink fallbackHref="/people" fallbackLabel="People" />
      <Busy label="Loading" className="space-y-12">
        <div className="flex items-center gap-5">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-9 w-44" />
            <Skeleton className="h-5 w-52 max-w-full" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="space-y-6">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-full" />
        </div>
        <div className="space-y-5">
          <h2 className="section-title">Roles</h2>
          <RowsSkeleton count={6} />
        </div>
      </Busy>
    </NarrowPage>
  );
}
