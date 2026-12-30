import { Busy, FieldsSkeleton } from "@/components/portal/loading/page-skeletons";
import { NarrowPage } from "@/components/portal/nav/app-shell";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function EditPersonLoading() {
  return (
    <NarrowPage className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref="/forms" fallbackLabel="Sign-up" />
        <h1 className="page-title">Edit answers</h1>
        <Skeleton className="h-5 w-64 max-w-full" />
      </div>
      <Busy label="Loading their answers" className="space-y-7">
        <FieldsSkeleton count={5} />
      </Busy>
    </NarrowPage>
  );
}
