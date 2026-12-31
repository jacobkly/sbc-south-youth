import { Busy } from "@/components/portal/loading/page-skeletons";
import { Columns } from "@/components/portal/nav/columns";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone opens Settings from another portal page.
export default function SettingsLoading() {
  return (
    <div className="space-y-12">
      <h1 className="page-title">Settings</h1>
      <Busy label="Loading settings">
        <Columns>
          <div className="space-y-4">
            <Skeleton className="h-7 w-28" />
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((tile) => (
                <Skeleton key={tile} className="aspect-[4/3] w-full rounded-lg" />
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-24 w-full" />
          </div>
        </Columns>
      </Busy>
    </div>
  );
}
