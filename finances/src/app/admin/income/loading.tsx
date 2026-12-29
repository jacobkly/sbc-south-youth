import { Busy } from "@/components/loading/page-skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function IncomeLoading() {
  return (
    <>
      <h1 className="sr-only">Income</h1>
      <Busy label="Loading income" className="space-y-8 @4xl/main:space-y-12">
        <div className="flex h-11 items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-11 w-24 rounded-full" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-14 w-64 @4xl/main:h-20 @4xl/main:w-96" />
          <Skeleton className="h-5 w-40" />
        </div>
        <Skeleton className="h-40 w-full @4xl/main:h-20" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </Busy>
    </>
  );
}
