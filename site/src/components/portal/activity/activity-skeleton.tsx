import { Skeleton } from "@/components/portal/ui/skeleton";

/** A day of feed items while the next ones load. */
export function ActivityFeedSkeleton() {
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)] gap-2 @4xl/main:grid-cols-[13rem_minmax(0,1fr)] @4xl/main:gap-x-10"
      aria-busy="true"
      aria-label="Loading activity"
    >
      <Skeleton className="h-7 w-28 @4xl/main:mt-3" />
      <ul>
        {[0, 1, 2, 3, 4].map((index) => (
          <li key={index} className="flex min-h-16 items-start gap-4 py-3 @4xl:py-3.5">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="flex justify-between gap-3">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-14" />
              </div>
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-24" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The filter buttons while the screen loads. */
export function ActivityFiltersSkeleton() {
  return (
    <div className="flex flex-wrap gap-2">
      {["w-28", "w-24", "w-32"].map((width) => (
        <Skeleton key={width} className={`h-11 rounded-full ${width}`} />
      ))}
    </div>
  );
}
