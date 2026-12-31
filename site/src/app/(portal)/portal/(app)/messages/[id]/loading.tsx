import { Busy } from "@/components/portal/loading/page-skeletons";
import { Columns } from "@/components/portal/nav/columns";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone opens a message from Messages.
export default function MessageLoading() {
  return (
    <div className="space-y-4">
      <BackLink fallbackHref="/messages" fallbackLabel="Messages" />
      <Busy label="Loading the message" className="space-y-12">
        <div className="space-y-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-5 w-56 max-w-full" />
        </div>
        <Columns>
          <div className="space-y-4">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-28 w-full" />
          </div>
        </Columns>
      </Busy>
    </div>
  );
}
