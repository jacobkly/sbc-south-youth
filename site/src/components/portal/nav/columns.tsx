import type { ReactNode } from "react";
import { cn } from "cn";

/** The two columns of a detail or settings screen, for a page that sometimes has just one. */
export const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:items-start @4xl/main:gap-x-16";

/**
 * A detail or settings screen: two columns that fill the frame once there's
 * room, so every screen starts and ends at the same edges.
 */
export function Columns({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn(COLUMNS, className)}>{children}</div>;
}

export function Column({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("min-w-0 space-y-12", className)}>{children}</div>;
}
