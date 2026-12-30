import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackupStatusSkeleton, HomeBackup } from "@/components/portal/home/backup-status";
import { ErrorsCardSkeleton, HomeErrors } from "@/components/portal/home/errors-card";
import { HomeStorage, StorageBarSkeleton } from "@/components/portal/home/storage-bar";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { SystemPhotos } from "@/components/portal/photos/system-photos";
import { LinkRow } from "@/components/portal/rows";
import { SectionLink } from "@/components/portal/section-link";
import { activityHref, DEFAULT_ACTIVITY_FILTERS } from "@/lib/portal/activity/filters";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { ERROR_DAYS } from "@/lib/portal/home/errors";

export const metadata: Metadata = {
  title: "System",
};

const PAST_BACKUPS_HREF = activityHref({ ...DEFAULT_ACTIVITY_FILTERS, scope: "platform", kind: "backups" });

/** How the parts that run on their own are doing. Home only brings one up when it needs a look. */
export default async function SystemPage() {
  // Only owners look after these. RLS and the summary functions check again.
  const me = await getCurrentUser();
  if (!me?.roles.includes("owner")) notFound();

  return (
    <div className="space-y-12">
      <SectionHeading quiet />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16">
        <div className="space-y-12">
          <section aria-labelledby="storage-heading" className="space-y-4">
            <div className="space-y-1">
              <h2 id="storage-heading" className="section-title">
                Storage
              </h2>
              <p className="text-sm text-muted-foreground">
                The free plan&apos;s space for files and data, shared by the site and finances.
              </p>
            </div>
            <Suspense fallback={<StorageBarSkeleton />}>
              <HomeStorage />
            </Suspense>
          </section>

          <Suspense>
            <SystemPhotos />
          </Suspense>

          <LinkRow href="/system/email" title="Email" detail="What's been sent, what bounced, and how much is left" />
        </div>

        <div className="space-y-12">
          <section aria-labelledby="backup-heading" className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="backup-heading" className="section-title">
                  Backups
                </h2>
                <SectionLink href={PAST_BACKUPS_HREF}>Past backups</SectionLink>
              </div>
              <p className="text-sm text-muted-foreground">A copy of the database and files, made each night.</p>
            </div>
            <Suspense fallback={<BackupStatusSkeleton />}>
              <HomeBackup />
            </Suspense>
          </section>

          <section aria-labelledby="errors-heading" className="space-y-4">
            <div className="space-y-1">
              <h2 id="errors-heading" className="section-title">
                Errors
              </h2>
              <p className="text-sm text-muted-foreground">
                Problems the site and portal ran into. Each stays here for {ERROR_DAYS} days.
              </p>
            </div>
            <Suspense fallback={<ErrorsCardSkeleton />}>
              <HomeErrors />
            </Suspense>
          </section>
        </div>
      </div>
    </div>
  );
}
