import { RequestListSkeleton } from "@/components/requests/request-list";
import { RequestsPayeesHeading } from "@/components/requests/requests-payees-heading";
import { Skeleton } from "@/components/ui/skeleton";

// In a group of its own, so it also shows when coming back from a request.
export default function RequestsLoading() {
  return (
    <div className="space-y-6">
      <RequestsPayeesHeading current="requests" />
      <div className="flex gap-2" aria-hidden>
        <Skeleton className="h-12 min-w-0 flex-1" />
        <Skeleton className="size-12 rounded-full" />
      </div>
      <Skeleton className="h-10 w-full rounded-full @4xl/main:w-96" aria-hidden />
      <RequestListSkeleton />
    </div>
  );
}
