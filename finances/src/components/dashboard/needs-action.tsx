import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "cn";
import type { DashboardSummary, StatusTotal } from "@/lib/dashboard/summary";
import { formatCents } from "@/lib/money";
import { DEFAULT_QUEUE_FILTERS, queueHref, type QueueTab } from "@/lib/requests/queue";

type Row = {
  tab: QueueTab;
  label: string;
  total: StatusTotal;
  /** Matches the status's color in the lists. */
  color: string;
};

/** One queue tab: how many it holds and how much, opening the tab. */
function ActionRow({ tab, label, total, color }: Row) {
  return (
    <li>
      <Link
        href={queueHref({ ...DEFAULT_QUEUE_FILTERS, tab })}
        className="flex min-h-14 items-center gap-3 rounded-2xl px-3 text-lg outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className={cn("min-w-5 font-semibold tabular-nums", color)}>{total.count}</span>
        <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
        <span className="font-medium tabular-nums">{formatCents(total.cents)}</span>
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}

/** What's waiting on the finance leader, most urgent first, or that nothing is. */
export function NeedsAction({ summary }: { summary: DashboardSummary }) {
  const { toPay, awaitingReview, needsInfo } = summary;
  const rows: Row[] = [
    { tab: "pay", label: "To pay", total: toPay, color: "text-pay" },
    { tab: "review", label: "To review", total: awaitingReview, color: "text-review" },
    { tab: "info", label: "Needs info", total: needsInfo, color: "text-info" },
  ];
  const waiting = rows.filter((row) => row.total.count > 0);
  const count = waiting.reduce((sum, row) => sum + row.total.count, 0);

  return (
    <section aria-labelledby="waiting">
      <h2 id="waiting" className="section-title">
        {count === 0 ? "All caught up" : `${count} waiting`}
      </h2>
      {count === 0 ? (
        <p className="mt-2 text-muted-foreground">Nothing to review or pay.</p>
      ) : (
        <ul className="-mx-3 mt-2">
          {waiting.map((row) => (
            <ActionRow key={row.tab} {...row} />
          ))}
        </ul>
      )}
    </section>
  );
}
