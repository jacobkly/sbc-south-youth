import { Busy, FieldsSkeleton } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function SignUpSettingsLoading() {
  return (
    <NarrowPage className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref="/sign-ups" fallbackLabel="Sign-ups" />
        <h1 className="page-title">Sign-up settings</h1>
        <Skeleton className="h-5 w-56" />
      </div>
      <Busy label="Loading settings" className="space-y-7">
        <Skeleton className="h-12 w-full" />
        <FieldsSkeleton count={3} />
        <Skeleton className="h-28 w-full" />
      </Busy>
    </NarrowPage>
  );
}
