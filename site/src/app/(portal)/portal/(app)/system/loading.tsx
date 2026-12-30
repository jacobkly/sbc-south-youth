import { BackupStatusSkeleton } from "@/components/portal/home/backup-status";
import { ErrorsCardSkeleton } from "@/components/portal/home/errors-card";
import { StorageBarSkeleton } from "@/components/portal/home/storage-bar";
import { SectionHeading } from "@/components/portal/nav/section-heading";

export default function SystemLoading() {
  return (
    <div className="space-y-12">
      <SectionHeading quiet />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16">
        <div className="space-y-4">
          <h2 className="section-title">Storage</h2>
          <StorageBarSkeleton />
        </div>
        <div className="space-y-12">
          <div className="space-y-4">
            <h2 className="section-title">Backups</h2>
            <BackupStatusSkeleton />
          </div>
          <div className="space-y-4">
            <h2 className="section-title">Errors</h2>
            <ErrorsCardSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
