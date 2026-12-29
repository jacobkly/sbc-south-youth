import { cn } from "cn";
import { REQUEST_STATUS_LABELS, type RequestStatus } from "@/lib/requests/format";

const STATUS_STYLES: Record<RequestStatus, string> = {
  draft: "text-muted-foreground",
  submitted: "text-review",
  needs_info: "text-info",
  approved: "text-pay",
  paid: "text-good",
  rejected: "text-destructive",
  cancelled: "text-muted-foreground",
};

/** A request's status: a dot and the word, in the status's color. */
export function StatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap",
        STATUS_STYLES[status],
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", status === "draft" ? "border-2 border-current" : "bg-current")}
      />
      {REQUEST_STATUS_LABELS[status]}
    </span>
  );
}
