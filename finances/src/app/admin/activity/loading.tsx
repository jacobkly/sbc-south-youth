import { ActivityFeedSkeleton } from "@/components/activity/activity-feed";
import { Skeleton } from "@/components/ui/skeleton";

export default function ActivityLoading() {
  return (
    <div className="space-y-6">
      <h1 className="page-title">Activity</h1>
      <div className="flex flex-wrap gap-2">
        {[12, 20, 20, 16, 14].map((width, index) => (
          <Skeleton key={index} className="h-10 rounded-full" style={{ width: `${width * 0.25}rem` }} />
        ))}
      </div>
      <div className="mt-4">
        <ActivityFeedSkeleton />
      </div>
    </div>
  );
}
