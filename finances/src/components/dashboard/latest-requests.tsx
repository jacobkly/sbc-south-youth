import { RequestList } from "@/components/requests/request-list";
import { SectionLink } from "@/components/section-link";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { QueueRow } from "@/lib/requests/queries";
import { DEFAULT_QUEUE_FILTERS, queueHref } from "@/lib/requests/queue";

/** The newest requests by purchase date, any status. */
export function LatestRequests({ rows }: { rows: QueueRow[] }) {
  return (
    <Card className="gap-2">
      <CardHeader>
        <CardTitle>
          <h2>Latest requests</h2>
        </CardTitle>
        <CardDescription>Newest purchases first</CardDescription>
        <CardAction>
          <SectionLink href={queueHref({ ...DEFAULT_QUEUE_FILTERS, tab: "all" })}>View all</SectionLink>
        </CardAction>
      </CardHeader>
      <RequestList rows={rows} showStatus />
    </Card>
  );
}
