import { Busy, FieldsSkeleton } from "@/components/portal/loading/page-skeletons";
import { BackLink } from "@/components/portal/nav/back-link";
import { Skeleton } from "@/components/portal/ui/skeleton";

export default function AddPersonLoading() {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <BackLink fallbackHref="/events" fallbackLabel="Sign-ups" />
        <h1 className="page-title">Add someone</h1>
        <Skeleton className="h-5 w-64 max-w-full" />
      </div>
      <Busy label="Loading the form" className="space-y-7">
        <FieldsSkeleton count={5} />
      </Busy>
    </div>
  );
}
