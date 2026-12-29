import Link from "next/link";
import { SectionLink } from "@/components/section-link";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { PayeeTotal } from "@/lib/dashboard/summary";
import { periodLabel, type Period } from "@/lib/dates";
import { formatCents } from "@/lib/money";

function payeeCount(count: number): string {
  return count === 1 ? "1 active payee" : `${count} active payees`;
}

/** Who was paid the most expenses this year, as bars against the top payee. */
export function TopPayees({ payees, period, activePayees }: { payees: PayeeTotal[]; period: Period; activePayees: number }) {
  const most = payees[0]?.cents ?? 0;

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle>
          <h2>Top payees</h2>
        </CardTitle>
        <CardDescription>
          Paid in {periodLabel(period)}, {payeeCount(activePayees)}
        </CardDescription>
        <CardAction>
          <SectionLink href="/admin/payees">All payees</SectionLink>
        </CardAction>
      </CardHeader>
      {payees.length > 0 ? (
        <ol className="-mx-3">
          {payees.map((payee) => (
            <li key={payee.id}>
              <Link
                href={`/admin/payees/${payee.id}`}
                className="block space-y-2 rounded-2xl px-3 py-3 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex items-baseline gap-3">
                  <span className="min-w-0 truncate font-semibold">{payee.name}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {payee.count === 1 ? "1 request" : `${payee.count} requests`}
                  </span>
                  <span className="ml-auto shrink-0 font-medium tabular-nums">{formatCents(payee.cents)}</span>
                </span>
                <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-foreground"
                    style={{ width: `${most > 0 ? Math.max(2, (payee.cents / most) * 100) : 0}%` }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <CardContent className="text-muted-foreground">Nobody has been paid in {periodLabel(period)} yet.</CardContent>
      )}
    </Card>
  );
}
