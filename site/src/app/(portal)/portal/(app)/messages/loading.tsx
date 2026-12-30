import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when someone with Messages opens it from another portal page.
export default function MessagesLoading() {
  return (
    <div className="space-y-8">
      <SectionHeading quiet />
      <Busy label="Loading messages" className="space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-11 w-72 max-w-full" />
          <div className="flex flex-wrap gap-2">
            {[56, 80, 64, 80, 96, 150].map((width, index) => (
              <Skeleton key={index} className="h-11 rounded-full" style={{ width }} />
            ))}
          </div>
        </div>
        <RowsSkeleton count={5} />
      </Busy>
    </div>
  );
}
