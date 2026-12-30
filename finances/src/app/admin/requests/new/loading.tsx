import { Busy, FieldsSkeleton } from "@/components/loading/page-skeletons";
import { NarrowPage } from "@/components/nav/app-shell";

export default function NewRequestLoading() {
  return (
    <NarrowPage className="space-y-7">
      <h1 className="page-title">New request</h1>
      <Busy label="Loading the form" className="space-y-7">
        <FieldsSkeleton count={5} />
      </Busy>
    </NarrowPage>
  );
}
