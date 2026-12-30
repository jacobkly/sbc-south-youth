import { Busy } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone opens Settings from another portal page.
export default function SettingsLoading() {
  return (
    <NarrowPage className="space-y-12">
      <h1 className="page-title">Settings</h1>
      <Busy label="Loading settings">
        <Skeleton className="h-7 w-28" />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((tile) => (
            <Skeleton key={tile} className="aspect-[4/3] w-full rounded-lg" />
          ))}
        </div>
      </Busy>
    </NarrowPage>
  );
}
