import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { PostKinds } from "@/components/portal/posts/post-kinds";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when a site editor opens Events.
export default function EventsLoading() {
  return (
    <div className="space-y-8">
      <SectionHeading quiet />
      <div className="space-y-2">
        <PostKinds current="/events" />
        <p className="text-sm text-muted-foreground">On the site’s Events page, their own pages, and calendars.</p>
      </div>
      <Busy label="Loading" className="grid gap-12 space-y-0 @4xl/main:grid-cols-2 @4xl/main:gap-16">
        {[0, 1].map((group) => (
          <div key={group} className="space-y-4">
            <Skeleton className="h-8 w-40" />
            <RowsSkeleton count={3} />
          </div>
        ))}
      </Busy>
    </div>
  );
}
