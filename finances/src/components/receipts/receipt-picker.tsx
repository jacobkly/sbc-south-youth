"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  CircleAlertIcon,
  CircleCheckIcon,
  FileTextIcon,
  ImagePlusIcon,
  LoaderCircleIcon,
  PlusIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react";
import type { PendingReceipt } from "@/components/receipts/use-pending-receipts";
import { ReceiptViewer } from "@/components/receipts/receipt-viewer";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatCents } from "@/lib/money";
import { neighborsOf } from "@/lib/receipts/swipe";
import { MAX_RECEIPTS } from "@/lib/receipts/upload";
import { formatRequestNumber, REQUEST_STATUS_LABELS } from "@/lib/requests/format";
import { cn } from "@/lib/utils";

/** The keys of picked files that repeat an earlier pick in the same list. */
export function pickedTwice(receipts: readonly PendingReceipt[]): Set<string> {
  const seen = new Set<string>();
  const repeats = new Set<string>();
  for (const { key, prepared } of receipts) {
    if (!prepared) continue;
    if (seen.has(prepared.sha256)) repeats.add(key);
    else seen.add(prepared.sha256);
  }
  return repeats;
}

/**
 * Adds receipt photos and PDFs to a form. On iOS the file input offers Take
 * Photo, Photo Library, and Files. On a computer, files can also be dropped.
 * Images open full screen with zoom, to check they're readable before saving.
 */
export function ReceiptPicker({
  id,
  receipts,
  problems,
  max = MAX_RECEIPTS,
  label = "Receipts",
  addLabel = "Add receipts",
  compact,
  repeats: repeatsAcross,
  onAdd,
  onRemove,
  locked,
  describedBy,
}: {
  id: string;
  receipts: PendingReceipt[];
  /** Why some picked files weren't added. */
  problems: string[];
  /** How many can be picked, which is less when some are already saved. */
  max?: number;
  /** Names the list of picked files. */
  label?: string;
  /** The button's text before anything is picked. */
  addLabel?: string;
  /** A small button, for one receipt in a list of them. */
  compact?: boolean;
  /** Files picked twice, when the form has a picker per receipt. Found in `receipts` when left out. */
  repeats?: ReadonlySet<string>;
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
  /** True while saving, so nothing changes mid-upload. */
  locked?: boolean;
  describedBy?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [viewingKey, setViewingKey] = useState<string | null>(null);

  const viewingIndex = receipts.findIndex((receipt) => receipt.key === viewingKey);
  const viewing = viewingIndex === -1 ? null : receipts[viewingIndex];
  // Photos that are ready. PDFs open in a tab, so swiping skips them.
  const { previous, next } = neighborsOf(receipts, viewingIndex, (receipt) =>
    Boolean(receipt.url && receipt.prepared?.width && receipt.prepared.height),
  );
  const full = receipts.length >= max;
  const canAdd = !full && !locked;
  const repeats = repeatsAcross ?? pickedTwice(receipts);
  const duplicates = receipts.filter((receipt) => receipt.matches.length > 0 || repeats.has(receipt.key));

  function pick() {
    input.current?.click();
  }

  return (
    <div
      className={cn("@container space-y-3 rounded-lg", dragging && "ring-2 ring-ring ring-offset-2 ring-offset-background")}
      onDragOver={(event) => {
        if (!canAdd || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        if (!canAdd) return;
        event.preventDefault();
        setDragging(false);
        onAdd(Array.from(event.dataTransfer.files));
      }}
    >
      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        multiple
        // Not `hidden`: some iOS versions ignore clicks on a display:none file input.
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          onAdd(Array.from(event.target.files ?? []));
          // Lets the same file be picked again after removing it.
          event.target.value = "";
        }}
      />

      {receipts.length === 0 ? (
        !full &&
        (compact ? (
          <Button
            type="button"
            id={id}
            variant="outline"
            disabled={locked}
            aria-describedby={describedBy}
            onClick={pick}
            className="w-full rounded-2xl border-dashed font-normal desktop:text-sm"
          >
            <ImagePlusIcon className="text-muted-foreground" aria-hidden />
            {addLabel}
          </Button>
        ) : (
          <Button
            type="button"
            id={id}
            variant="outline"
            disabled={locked}
            aria-describedby={describedBy}
            onClick={pick}
            className="h-24 w-full flex-col gap-1 rounded-2xl border-dashed font-normal desktop:text-sm"
          >
            <ImagePlusIcon className="size-6 text-muted-foreground" aria-hidden />
            <span>{addLabel}</span>
            <span className="hidden text-sm text-muted-foreground desktop:inline">or drop files here</span>
          </Button>
        ))
      ) : (
        // Matches the gallery, which goes by its own width.
        <ul className="grid grid-cols-3 gap-2 @xl:grid-cols-4" aria-label={label}>
          {receipts.map((receipt) => (
            <li key={receipt.key}>
              <ReceiptTile
                receipt={receipt}
                duplicate={duplicates.includes(receipt)}
                locked={locked}
                onView={() => setViewingKey(receipt.key)}
                onRemove={() => onRemove(receipt.key)}
              />
            </li>
          ))}
          {canAdd && (
            <li>
              <Button
                type="button"
                id={id}
                variant="outline"
                aria-describedby={describedBy}
                onClick={pick}
                className="aspect-3/4 h-auto w-full flex-col gap-1 rounded-2xl border-dashed font-normal"
              >
                <PlusIcon className="size-5 text-muted-foreground" aria-hidden />
                Add more
              </Button>
            </li>
          )}
        </ul>
      )}

      {problems.length > 0 && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertDescription>
            <ul className="space-y-1">
              {problems.map((problem) => (
                <li key={problem} className="break-words">
                  {problem}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {duplicates.length > 0 && (
        <Alert role="status">
          <TriangleAlertIcon />
          <AlertDescription>
            <ul className="space-y-1">
              {duplicates.flatMap((receipt) =>
                // A repeat's matches are already listed under its first pick.
                repeats.has(receipt.key) ? (
                  <li key={receipt.key} className="break-words">
                    {receipt.name} was picked twice.
                  </li>
                ) : (
                  receipt.matches.map((match) => (
                    <li key={`${receipt.key}-${match.requestId}`} className="break-words">
                      {receipt.name} is already{" "}
                      {match.current ? (
                        "saved on this request."
                      ) : (
                        <>
                          on{" "}
                          <Link href={`/admin/requests/${match.requestId}`} target="_blank">
                            {formatRequestNumber(match.requestNumber)}
                            <span className="sr-only"> (opens in a new tab)</span>
                          </Link>
                          : {match.payeeName ?? "Unknown payee"}, {formatCents(match.amountCents)},{" "}
                          {REQUEST_STATUS_LABELS[match.status].toLowerCase()}.
                        </>
                      )}
                    </li>
                  ))
                ),
              )}
            </ul>
            <p className="mt-1">Check it isn&apos;t the same purchase. You can still save it.</p>
          </AlertDescription>
        </Alert>
      )}

      {viewing?.url && viewing.prepared?.width && viewing.prepared.height && (
        <ReceiptViewer
          title={viewing.name}
          url={viewing.url}
          width={viewing.prepared.width}
          height={viewing.prepared.height}
          onPrevious={previous ? () => setViewingKey(previous.key) : undefined}
          onNext={next ? () => setViewingKey(next.key) : undefined}
          onClose={() => setViewingKey(null)}
        />
      )}
    </div>
  );
}

const STATUS_TEXT: Partial<Record<PendingReceipt["status"], string>> = {
  processing: "Preparing…",
  uploading: "Uploading…",
  uploaded: "Uploaded",
  failed: "Didn't upload",
};

function ReceiptTile({
  receipt,
  duplicate,
  locked,
  onView,
  onRemove,
}: {
  receipt: PendingReceipt;
  /** Already on a saved request, or picked twice. */
  duplicate: boolean;
  locked?: boolean;
  onView: () => void;
  onRemove: () => void;
}) {
  const { name, status, prepared, url } = receipt;
  const isPdf = prepared?.mimeType === "application/pdf";
  const busy = status === "processing" || status === "uploading";
  // Uploaded files belong to the saved draft now; they're removed from its page.
  const removable = !locked && status !== "uploaded" && status !== "uploading";
  const statusText = STATUS_TEXT[status];
  const label = duplicate ? `${name}, possible duplicate` : name;

  const body =
    url && !isPdf ? (
      // Blob URL of a local file, so next/image doesn't apply.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className="size-full object-cover" />
    ) : (
      <span className="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-muted-foreground">
        {isPdf ? (
          <FileTextIcon className="size-6" aria-hidden />
        ) : (
          <LoaderCircleIcon className="size-6 animate-spin" aria-hidden />
        )}
        <span className="line-clamp-2 break-all">{name}</span>
      </span>
    );

  const frame = cn(
    "relative block aspect-3/4 w-full overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring",
    status === "failed" && "border-destructive",
  );

  return (
    <div className="relative">
      {url && isPdf ? (
        <a href={url} target="_blank" rel="noopener" className={frame} aria-label={`Open ${label}`}>
          {body}
        </a>
      ) : url ? (
        <button type="button" className={frame} onClick={onView} aria-label={`View ${label}`}>
          {body}
        </button>
      ) : (
        <div className={frame} role="img" aria-label={`Preparing ${name}`}>
          {body}
        </div>
      )}

      {statusText && status !== "processing" && (
        <span
          className={cn(
            "pointer-events-none absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded-md bg-background/90 px-1 py-0.5 text-xs font-medium",
            status === "failed" && "text-destructive",
          )}
        >
          {busy && <LoaderCircleIcon className="size-3 animate-spin" aria-hidden />}
          {status === "uploaded" && <CircleCheckIcon className="size-3" aria-hidden />}
          {statusText}
        </span>
      )}

      {duplicate && !statusText && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 rounded-md bg-amber-100 px-1 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          <TriangleAlertIcon className="size-3" />
          Duplicate
        </span>
      )}

      {removable && (
        <Button
          type="button"
          variant="secondary"
          size="icon"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          className="absolute top-1 right-1 size-9 rounded-full border shadow-sm"
        >
          <XIcon />
        </Button>
      )}
    </div>
  );
}
