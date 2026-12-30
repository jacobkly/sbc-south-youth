import { NarrowPage } from "@/components/portal/nav/app-shell";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function PersonLoading() {
  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-6" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-11 w-full sm:w-64" />
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-24 w-full" />
      </div>
    </NarrowPage>
  );
}
