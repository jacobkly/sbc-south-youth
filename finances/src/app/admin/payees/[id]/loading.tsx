import { Busy } from "@/components/loading/page-skeletons";
import { BackLink } from "@/components/nav/back-link";
import { Skeleton } from "@/components/ui/skeleton";

export default function PayeeLoading() {
  return (
    <div className="space-y-2">
      <BackLink fallbackHref="/admin/payees" fallbackLabel="Payees" />
      <Busy label="Loading the payee" className="space-y-12 @4xl/main:space-y-16">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:items-start @4xl/main:gap-x-16">
          <div className="space-y-6">
            <Skeleton className="h-24 w-64" />
            <Skeleton className="h-20" />
          </div>
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-48" />
      </Busy>
    </div>
  );
}
