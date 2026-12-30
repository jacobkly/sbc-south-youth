import { LoadError } from "@/components/portal/load-error";
import { StatusWord } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { reportPortalError } from "@/lib/portal/errors";
import { backupStatus, type BackupReport, type BackupStatus as Status } from "@/lib/portal/home/backup";
import { loadLastBackup } from "@/lib/portal/home/queries";

/**
 * The newest backup on an owner's Home: none yet, last night's with its
 * sizes, or a warning once it's more than 48 hours old.
 */
export function BackupStatus({ status }: { status: Status }) {
  if (status.state === "none") {
    return (
      <div className="space-y-1">
        <p className="font-medium">No backup yet</p>
        <p className="text-sm text-muted-foreground">Once the nightly backup runs, its time and size show here.</p>
      </div>
    );
  }

  const stale = status.state === "stale";
  return (
    <div className="space-y-1">
      <StatusWord tone={stale ? "info" : "good"}>{stale ? "Late" : "Working"}</StatusWord>
      <p className="font-medium">
        <span className="sr-only">Last backup: </span>
        <time dateTime={status.at}>{status.when}</time>
      </p>
      <p className="text-sm text-muted-foreground">{status.sizes}</p>
      {stale && (
        <p className="pt-1 text-sm text-info">
          That was {status.age}. Backups run each night, so check that the backup job is still running.
        </p>
      )}
    </div>
  );
}

export function BackupStatusSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading backups">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-5 w-44" />
      <Skeleton className="h-4 w-56 max-w-full" />
    </div>
  );
}

/** Loads the newest backup as the signed-in owner. A failure only hides this section, not the rest of Home. */
export async function HomeBackup() {
  let report: BackupReport | null;
  try {
    report = await loadLastBackup();
  } catch (error) {
    await reportPortalError("Home backups", error);
    return <LoadError text="Backups couldn't load." />;
  }
  return <BackupStatus status={backupStatus(report, new Date())} />;
}
