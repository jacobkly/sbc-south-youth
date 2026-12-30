import type { ReactNode } from "react";
import Link from "next/link";
import { Headline } from "@/components/money";
import { BackLink } from "@/components/nav/back-link";
import { Cell, Cells } from "@/components/reports/totals";
import { RequestList } from "@/components/requests/request-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PayeeRow } from "@/lib/payees/columns";
import type { PayeeTotals } from "@/lib/payees/totals";
import type { QueueRow } from "@/lib/requests/queries";

/** A payee's totals, contact details, and newest requests. */
export function PayeeDetail({
  payee,
  totals,
  year,
  requests,
  totalRequests,
  allRequestsHref,
  actions,
}: {
  payee: PayeeRow;
  totals: PayeeTotals;
  year: number;
  /** Newest first. */
  requests: QueueRow[];
  /** All of the payee's requests, which can be more than are shown. */
  totalRequests: number;
  /** The queue filtered to this payee. */
  allRequestsHref: string;
  /** Shown beside the name. Left out for anyone who can only view. */
  actions?: ReactNode;
}) {
  const details: [string, ReactNode][] = [];
  if (payee.email) {
    details.push([
      "Email",
      <a key="email" href={`mailto:${payee.email}`} className="underline underline-offset-4">
        {payee.email}
      </a>,
    ]);
  }
  if (payee.payment_handle) details.push(["Payment handle", payee.payment_handle]);
  if (payee.notes) details.push(["Notes", payee.notes]);

  const waiting = totals.toPayCount === 1 ? "1 request" : `${totals.toPayCount} requests`;

  return (
    <div className="space-y-12 @4xl/main:space-y-16">
      <div className="space-y-2">
        <BackLink fallbackHref="/admin/payees" fallbackLabel="Payees" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="page-title break-words">{payee.full_name}</h1>
            {(!payee.is_active || payee.user_id) && (
              <div className="flex flex-wrap gap-2">
                {!payee.is_active && <Badge variant="outline">Inactive</Badge>}
                {payee.user_id && <Badge variant="secondary">Has account</Badge>}
              </div>
            )}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      </div>

      {/* On a PC the totals and details sit side by side, above the full-width requests. */}
      <div className="grid gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:items-start @4xl/main:gap-x-16">
        <section aria-label="Totals" className="space-y-6 @4xl/main:space-y-10">
          <Headline label={`Paid in ${year}`} cents={totals.paidInYear} />
          <div className="@container">
            <Cells>
              <Cell label="Paid all time" cents={totals.paidAllTime} />
              <Cell label="To pay" cents={totals.toPay} detail={totals.toPayCount > 0 ? waiting : undefined} />
            </Cells>
          </div>
        </section>

        <section aria-labelledby="details-heading" className="space-y-3">
          <h2 id="details-heading" className="section-title">
            Details
          </h2>
          {details.length > 0 ? (
            <dl className="divide-y">
              {details.map(([term, value]) => (
                <div key={term} className="space-y-0.5 py-3">
                  <dt className="text-sm text-muted-foreground">{term}</dt>
                  <dd className="break-words whitespace-pre-wrap">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-muted-foreground">No contact info.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="requests-heading" className="space-y-3">
        <h2 id="requests-heading" className="section-title">
          Requests
        </h2>
        {requests.length > 0 ? (
          <>
            <RequestList rows={requests} showStatus showPayee={false} />
            {totalRequests > requests.length && (
              <Button
                variant="outline"
                className="w-full md:w-auto md:px-5 @4xl/main:mx-auto @4xl/main:flex @4xl/main:w-fit @4xl/main:px-8"
                asChild
              >
                <Link href={allRequestsHref}>See all {totalRequests} requests</Link>
              </Button>
            )}
          </>
        ) : (
          <div className="py-14 text-center text-muted-foreground">
            <p>No requests for this payee yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}
