import type { ReactNode } from "react";
import Link from "next/link";
import { FileXIcon, MessageCircleQuestionIcon, PencilIcon, TriangleAlertIcon } from "lucide-react";
import { Money } from "@/components/money";
import { BackLink } from "@/components/nav/back-link";
import { ReceiptGallery, type GalleryGroup, type GalleryReceipt } from "@/components/receipts/receipt-gallery";
import { StatusBadge } from "@/components/requests/status-badge";
import { StatusTimeline, type TimelineEvent } from "@/components/requests/status-timeline";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatDate, laDateOf } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import type { SignedReceiptUrls } from "@/lib/receipts/signed-urls";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/lib/requests/actions";
import { formatRequestNumber, REQUEST_TYPE_LABELS, type RequestStatus } from "@/lib/requests/format";
import type { RequestType } from "@/lib/requests/schema";
import { infoRequestNote } from "@/lib/requests/status";

export type RequestDetailData = {
  request_number: number;
  status: RequestStatus;
  type: RequestType;
  amount_cents: number;
  purchase_date: string;
  vendor: string | null;
  description: string | null;
  no_receipt: boolean;
  no_receipt_reason: string | null;
  external_approver: string | null;
  paid_at: string | null;
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  /** Left out on a requester's own request, since it's always them. */
  payee?: { full_name: string } | null;
  /** In order. There's always at least one. */
  lines: { id: string; amount_cents: number; vendor: string | null }[];
  /** Oldest first. */
  receipts: {
    id: string;
    line_id: string;
    storage_path: string;
    original_filename: string;
    mime_type: string;
    width: number | null;
    height: number | null;
  }[];
};

export type LateWarning = {
  days: number;
  limitDays: number;
  /** Measured to when it was sent for review, not to today. */
  sent: boolean;
};

/** The id of the Tags detail's label, for an editor in it to read as "Tags". */
export const TAGS_LABEL_ID = "request-tags-label";

/** A column on a PC. On a phone it drops out of the layout, so its sections join the page's single column. */
const COLUMN = "contents @4xl/main:flex @4xl/main:flex-col @4xl/main:gap-12";

/** A detail's line: its name, then its value, side by side at every width. */
const DETAIL = "grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 py-4";

/** Each detail and its value. A null value wasn't recorded. */
function detailRows(request: RequestDetailData): [string, string | null][] {
  const rows: [string, string | null][] = [
    ["Type", REQUEST_TYPE_LABELS[request.type]],
    ["Purchase date", formatDate(request.purchase_date)],
    // With several receipts, it's the list of their vendors.
    [request.lines.length > 1 ? "Vendors" : "Vendor", request.vendor],
    ["Description", request.description],
  ];
  if (request.external_approver) rows.push(["Approved by", request.external_approver]);
  if (request.paid_at) {
    const method = request.payment_method && PAYMENT_METHOD_LABELS[request.payment_method];
    rows.push(
      ["Paid", formatDate(laDateOf(request.paid_at))],
      ["Paid with", [method, request.payment_reference].filter(Boolean).join(" · ") || null],
    );
  }
  return rows;
}

function galleryReceipt(receipt: RequestDetailData["receipts"][number]): GalleryReceipt {
  return {
    id: receipt.id,
    path: receipt.storage_path,
    name: receipt.original_filename,
    mimeType: receipt.mime_type,
    width: receipt.width,
    height: receipt.height,
  };
}

/** Each receipt's amount and vendor, over its files. */
function receiptGroups(request: RequestDetailData): GalleryGroup[] {
  return request.lines.map((line, index) => {
    const title = line.vendor ?? `Receipt ${index + 1}`;
    return {
      id: line.id,
      title,
      // Keyed, since React checks elements a Server Component passes in props.
      header: (
        <div key="header" className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-medium break-words">{title}</span>
          <span className="shrink-0 tabular-nums">{formatCents(line.amount_cents)}</span>
        </div>
      ),
      // "No receipt on file" already says so for all of them.
      empty: !request.no_receipt && (
        <p key="empty" className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <FileXIcon className="size-4" aria-hidden />
          No receipt
        </p>
      ),
      receipts: request.receipts.filter((receipt) => receipt.line_id === line.id).map(galleryReceipt),
    };
  });
}

/** A request's summary, receipts, details, and history, with room for the actions the signed-in person can take. */
export function RequestDetail({
  request,
  events,
  payeeNames,
  signed,
  late,
  actions,
  tags,
  editHref,
  backHref = "/admin/requests",
  backLabel = "Requests",
}: {
  request: RequestDetailData;
  /** Oldest first. */
  events: TimelineEvent[];
  payeeNames: ReadonlyMap<string, string>;
  signed: SignedReceiptUrls | null;
  late: LateWarning | null;
  /** Shown under the summary. Left out for anyone who can only view. */
  actions?: ReactNode;
  /**
   * The first detail, labelled by `TAGS_LABEL_ID`. Left out for a requester,
   * who never sees tags.
   */
  tags?: ReactNode;
  /** Where to edit it, while it can still be edited by this user. */
  editHref?: string;
  /** Where the back link goes when there's no page to go back to. */
  backHref?: string;
  backLabel?: string;
}) {
  const { receipts } = request;
  const missing = request.status === "needs_info" ? infoRequestNote(events) : null;

  return (
    <div className="space-y-10 @4xl/main:space-y-14">
      <div className="space-y-4">
        <BackLink fallbackHref={backHref} fallbackLabel={backLabel} />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex min-h-11 items-center gap-3 text-muted-foreground">
              <span className="tabular-nums">{formatRequestNumber(request.request_number)}</span>
              <StatusBadge status={request.status} />
            </div>
            <h1>
              <Money
                cents={request.amount_cents}
                className="mt-2 text-[3.25rem] leading-none @4xl/main:text-[4.5rem]"
              />
            </h1>
            {request.payee && <p className="mt-3 text-xl font-medium break-words">{request.payee.full_name}</p>}
          </div>
          {editHref && (
            <Button variant="outline" className="shrink-0" asChild>
              <Link href={editHref}>
                <PencilIcon aria-hidden />
                Edit
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/*
        On a PC the actions and details sit on the left, and the receipts and
        history on the right. On a phone the two columns merge into one, and
        `order` keeps the receipts above the details.
      */}
      <div className="flex flex-col gap-10 @4xl/main:grid @4xl/main:grid-cols-2 @4xl/main:items-start @4xl/main:gap-x-16">
        <div className={COLUMN}>
          {missing && (
            <Alert role="note">
              <MessageCircleQuestionIcon />
              <AlertTitle>What&apos;s missing</AlertTitle>
              <AlertDescription className="break-words whitespace-pre-wrap">{missing}</AlertDescription>
            </Alert>
          )}

          {late && (
            <Alert role="note">
              <TriangleAlertIcon />
              <AlertTitle>Late</AlertTitle>
              <AlertDescription>
                {late.sent ? `Sent ${late.days} days after purchase.` : `Bought ${late.days} days ago.`} Requests are
                due within {late.limitDays} days of purchase.
              </AlertDescription>
            </Alert>
          )}

          {actions}

          <section aria-labelledby="details-heading" className="order-1 space-y-2">
            <h2 id="details-heading" className="section-title">
              Details
            </h2>
            <dl className="divide-y">
              {tags && (
                <div className={DETAIL}>
                  <dt id={TAGS_LABEL_ID} className="text-muted-foreground">
                    Tags
                  </dt>
                  <dd className="min-w-0">{tags}</dd>
                </div>
              )}
              {detailRows(request).map(([term, value]) => (
                <div key={term} className={DETAIL}>
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="min-w-0 break-words whitespace-pre-wrap">
                    {value ?? <span className="text-muted-foreground">Not recorded</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className={COLUMN}>
          <section aria-labelledby="receipts-heading" className="space-y-4">
            <h2 id="receipts-heading" className="section-title">
              Receipts
            </h2>
            {request.no_receipt && (
              <Alert role="note">
                <FileXIcon />
                <AlertTitle>No receipt on file</AlertTitle>
                {request.no_receipt_reason && (
                  <AlertDescription className="break-words whitespace-pre-wrap">
                    {request.no_receipt_reason}
                  </AlertDescription>
                )}
              </Alert>
            )}
            {request.lines.length > 1 ? (
              <ReceiptGallery groups={receiptGroups(request)} initial={signed} />
            ) : receipts.length > 0 ? (
              <ReceiptGallery receipts={receipts.map(galleryReceipt)} initial={signed} />
            ) : (
              !request.no_receipt && <p className="text-muted-foreground">No receipts yet.</p>
            )}
          </section>

          <section aria-labelledby="history-heading" className="order-1 space-y-5">
            <h2 id="history-heading" className="section-title">
              History
            </h2>
            <StatusTimeline events={events} payeeNames={payeeNames} />
          </section>
        </div>
      </div>
    </div>
  );
}
