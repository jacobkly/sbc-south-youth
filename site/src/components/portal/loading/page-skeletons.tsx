import type { ReactNode } from "react";
import { cn } from "cn";
import { Skeleton } from "@/components/portal/ui/skeleton";

/*
 * Pieces for the loading screens. Every page has one, so a tap shows the
 * new screen at once instead of doing nothing until its data arrives.
 */

/** Grey blocks where a page's content will go, announced as loading. */
export function Busy({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("space-y-4", className)} aria-busy="true" aria-label={label}>
      {children}
    </div>
  );
}

/** A form's fields: a label over each box. */
export function FieldsSkeleton({ count }: { count: number }) {
  return Array.from({ length: count }, (_, index) => (
    <div key={index} className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-12 w-full" />
    </div>
  ));
}

/** A list's rows: a name over its details, with a status on the right. */
export function RowsSkeleton({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex min-h-16 items-center gap-3 py-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={cn("h-5", index % 2 ? "w-2/5" : "w-3/5")} />
            <Skeleton className={cn("h-4", index % 2 ? "w-3/5" : "w-2/5")} />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}
