import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Any page without its own loading screen shows this one, so it has no title.
export default function PortalLoading() {
  return (
    <Busy label="Loading" className="space-y-4">
      <Skeleton className="h-9 w-40" />
      <RowsSkeleton count={5} />
    </Busy>
  );
}
