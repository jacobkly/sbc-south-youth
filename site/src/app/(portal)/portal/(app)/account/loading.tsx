import { Busy, FieldsSkeleton } from "@/components/portal/loading/page-skeletons";
import { Column, Columns } from "@/components/portal/nav/columns";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone opens Account from another portal page.
export default function AccountLoading() {
  return (
    <div className="space-y-12">
      <h1 className="page-title">Account</h1>
      <Busy label="Loading your account">
        <Columns>
          <Column>
            <div className="flex items-center gap-4">
              <Skeleton className="size-20 rounded-full" />
              <Skeleton className="h-11 w-36 rounded-full" />
            </div>
            <Skeleton className="h-28 w-full" />
          </Column>
          <Column className="space-y-7">
            <FieldsSkeleton count={3} />
          </Column>
        </Columns>
      </Busy>
    </div>
  );
}
