import { PostKinds } from "@/components/portal/posts/post-kinds";
import { Skeleton } from "@/components/portal/ui/skeleton";

// Shown at once when a site editor opens Calendar.
export default function CalendarLoading() {
  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Posts</h1>
          <p className="text-muted-foreground">Turn off a Friday with no youth. The site’s calendar shows it right away.</p>
        </div>
        <Skeleton className="h-11 w-24 shrink-0" />
      </div>
      <PostKinds current="/calendar" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-28" />
        <ul className="divide-y rounded-xl border bg-card" aria-busy="true" aria-label="Loading">
          {[0, 1, 2, 3].map((row) => (
            <li key={row} className="flex min-h-15 items-center justify-between px-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-8" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
