import { cn } from "cn";
import { formatStorage, STORAGE_LIMIT_BYTES, storageUsage, type StorageLevel } from "@/lib/receipts/storage";

const BAR_STYLES: Record<StorageLevel, string> = {
  ok: "bg-foreground",
  warning: "bg-info",
  critical: "bg-destructive",
};

const NOTES: Record<StorageLevel, { text: string; className?: string }> = {
  ok: { text: "of the 1 GB free plan" },
  warning: { text: "of the 1 GB free plan. It's getting full.", className: "text-info" },
  critical: {
    text: "of the 1 GB free plan. Past 1 GB, the free plan may limit the app.",
    className: "text-destructive",
  },
};

/** Receipt storage used against the 1 GB free plan, with warnings at 70% and 90%. */
export function StorageMeter({ bytes }: { bytes: number }) {
  const { percent, level } = storageUsage(bytes);
  // Keep a sliver visible once anything is stored.
  const width = bytes > 0 ? Math.min(100, Math.max(1, (bytes / STORAGE_LIMIT_BYTES) * 100)) : 0;
  const note = NOTES[level];

  return (
    <section aria-labelledby="storage-label" className="space-y-2">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="storage-label" className="text-muted-foreground">
          Receipt storage
        </h2>
        <span className="font-medium tabular-nums">{formatStorage(bytes)}</span>
      </div>
      <div
        role="meter"
        aria-labelledby="storage-label"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(percent, 100)}
        aria-valuetext={`${percent}%, ${formatStorage(bytes)} of 1 GB`}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("h-full rounded-full", BAR_STYLES[level])} style={{ width: `${width}%` }} />
      </div>
      <p className={cn("text-sm text-muted-foreground", note.className)}>
        <span className="tabular-nums">{percent}%</span> {note.text}
      </p>
    </section>
  );
}
