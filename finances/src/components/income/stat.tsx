import type { ReactNode } from "react";

export const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The numbers behind a headline: a row each on a phone, and side by side when there's room. */
export function Stats({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <dl className="divide-y @lg:grid @lg:auto-cols-fr @lg:grid-flow-col @lg:gap-x-8 @lg:divide-y-0">{children}</dl>
    </div>
  );
}

/** One number in a month's summary, with a line about it. */
export function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 @lg:flex-col @lg:justify-start @lg:gap-1 @lg:py-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right @lg:text-left">
        <span className="block text-xl font-semibold tracking-tight tabular-nums">{value}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </dd>
    </div>
  );
}
