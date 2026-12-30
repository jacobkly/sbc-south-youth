import { Busy, FieldsSkeleton, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when an owner opens the invite form.
export default function InviteLoading() {
  return (
    <NarrowPage className="space-y-8">
      <div className="space-y-2">
        <BackLink fallbackHref="/people" fallbackLabel="People" />
        <h1 className="page-title">Invite someone</h1>
        <Skeleton className="h-6 w-72 max-w-full" />
      </div>
      <Busy label="Loading" className="space-y-7">
        <FieldsSkeleton count={2} />
        <RowsSkeleton count={5} />
        <Skeleton className="h-13 w-full rounded-full" />
      </Busy>
    </NarrowPage>
  );
}
