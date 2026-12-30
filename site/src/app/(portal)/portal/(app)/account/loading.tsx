import { Busy, FieldsSkeleton } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone opens Account from another portal page.
export default function AccountLoading() {
  return (
    <NarrowPage className="space-y-12">
      <h1 className="page-title">Account</h1>
      <Busy label="Loading your account" className="space-y-12">
        <div className="flex items-center gap-4">
          <Skeleton className="size-20 rounded-full" />
          <Skeleton className="h-11 w-36 rounded-full" />
        </div>
        <Skeleton className="h-28 w-full" />
        <div className="space-y-7">
          <FieldsSkeleton count={3} />
        </div>
      </Busy>
    </NarrowPage>
  );
}
