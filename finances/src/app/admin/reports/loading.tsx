import { Busy } from "@/components/loading/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReportsLoading() {
  return (
    <>
      <h1 className="sr-only">Reports</h1>
      <Busy label="Loading the report" className="space-y-8 @4xl/main:space-y-12">
        <div className="flex h-11 items-center justify-between">
          <Skeleton className="h-6 w-56 @4xl/main:w-96" />
          <Skeleton className="size-11 rounded-full" />
        </div>
        <Skeleton className="h-11 w-full @4xl/main:w-96" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-14 w-64 @4xl/main:h-20 @4xl/main:w-96" />
          <Skeleton className="h-5 w-40" />
        </div>
        <Skeleton className="h-64 w-full" />
      </Busy>
    </>
  );
}
