import { Skeleton } from "@/components/portal/ui/skeleton";

export default function EventSignUpsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <Skeleton className="h-11 w-28" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-5 w-64 max-w-full" />
          <Skeleton className="h-5 w-40 rounded-full" />
        </div>
      </div>
      <Skeleton className="h-11 w-full sm:w-96" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}
