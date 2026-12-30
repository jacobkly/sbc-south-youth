import { Busy } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function PersonLoading() {
  return (
    <NarrowPage className="space-y-12">
      <div className="space-y-3">
        <BackLink fallbackHref="/sign-ups" fallbackLabel="Sign-ups" />
        <Skeleton className="h-9 w-48" />
        <Skeleton className="h-5 w-56" />
      </div>
      <Busy label="Loading sign-up" className="space-y-12">
        <Skeleton className="h-11 w-full rounded-full sm:w-64" />
        <div className="space-y-6">
          <Skeleton className="h-7 w-28" />
          {[0, 1, 2, 3, 4].map((row) => (
            <Skeleton key={row} className="h-5 w-3/4" />
          ))}
        </div>
      </Busy>
    </NarrowPage>
  );
}
