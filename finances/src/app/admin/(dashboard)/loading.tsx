import { Busy } from "@/components/loading/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

// In a group of its own, so it also shows when coming back from a page under /admin.
export default function HomeLoading() {
  return (
    <Busy
      label="Loading home"
      className="grid grid-cols-1 gap-y-12 space-y-0 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:gap-x-16"
    >
      <div>
        <Skeleton className="h-6 w-32" />
        <Skeleton className="mt-3 h-14 w-64 @4xl/main:h-20 @4xl/main:w-96" />
        <Skeleton className="mt-4 h-5 w-56" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
      <Skeleton className="h-72" />
      <Skeleton className="h-72" />
    </Busy>
  );
}
