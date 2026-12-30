import { ActivityFeedSkeleton, ActivityFiltersSkeleton } from "@/components/portal/activity/activity-skeleton";
import { SectionHeading } from "@/components/portal/nav/section-heading";

// Shown at once when someone opens Activity from another portal page.
export default function ActivityLoading() {
  return (
    <div className="space-y-8">
      <div className="flex min-h-11 items-center">
        <SectionHeading />
      </div>
      <div className="space-y-10">
        <ActivityFiltersSkeleton />
        <ActivityFeedSkeleton />
      </div>
    </div>
  );
}
