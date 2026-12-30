import { Skeleton } from "@/components/portal/ui/skeleton";

export default function SignUpsLoading() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Sign-ups</h1>
        <p className="text-muted-foreground">Who&apos;s coming to big events, and who still has to pay.</p>
      </header>
      <div
        className="grid grid-cols-1 gap-8 @4xl/main:grid-cols-2 @4xl/main:items-start"
        aria-busy="true"
        aria-label="Loading"
      >
        {[0, 1].map((column) => (
          <div key={column} className="space-y-3">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
