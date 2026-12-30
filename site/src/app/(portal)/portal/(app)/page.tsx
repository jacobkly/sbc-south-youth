import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackupStatusSkeleton, HomeBackup } from "@/components/portal/home/backup-status";
import { HomeEmailAlert } from "@/components/portal/home/email-alert";
import { ErrorsCardSkeleton, HomeErrors } from "@/components/portal/home/errors-card";
import { HomeHeadcount } from "@/components/portal/home/headcount-card";
import { HomeMessages } from "@/components/portal/home/messages-card";
import { HomePosts } from "@/components/portal/home/posts-card";
import { HomeSignUps } from "@/components/portal/home/sign-ups-card";
import { HomeStorage, StorageBarSkeleton } from "@/components/portal/home/storage-bar";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { LinkRow } from "@/components/portal/rows";
import { SectionLink } from "@/components/portal/section-link";
import { readPortalEnv } from "@/lib/env";
import { activityHref, DEFAULT_ACTIVITY_FILTERS } from "@/lib/portal/activity/filters";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { ERROR_DAYS } from "@/lib/portal/home/errors";
import { navFor } from "@/lib/portal/nav-items";
import { canUseFinances, hasRole } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Home",
};

const PAST_BACKUPS_HREF = activityHref({ ...DEFAULT_ACTIVITY_FILTERS, scope: "platform", kind: "backups" });

export default async function PortalHome() {
  // The layout already checked access, so this is an active person with a portal role.
  const user = await getCurrentUser();
  if (!user) return null;

  // Someone who only counts heads has one screen, so it's their home.
  const { home } = navFor(user.roles);
  if (home.href !== "/") redirect(home.href);

  const firstName = user.full_name.trim().split(/\s+/)[0];
  const isOwner = user.roles.includes("owner");
  const financesUrl = canUseFinances(user.roles) ? readPortalEnv().financesUrl : null;
  // storage_summary() leaves out requesters and the Attendance role, which have nothing to upload here.
  const storage = hasRole(user.roles, "finance_viewer", "site_editor", "site_messages");

  return (
    <div className="space-y-12">
      <SectionHeading quiet />

      {isOwner && (
        <Suspense fallback={null}>
          <HomeEmailAlert />
        </Suspense>
      )}

      {/* What's waiting comes first, and how the free plan and nightly jobs are doing sits beside it on a PC. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:gap-x-16">
        <section aria-labelledby="hello">
          <h2 id="hello" className="page-title">
            {firstName ? `Hi, ${firstName}` : "Welcome"}
          </h2>
          <ul className="mt-4 space-y-1">
            {hasRole(user.roles, "site_messages") && <HomeMessages />}
            {isOwner && (
              <Suspense fallback={null}>
                <HomeSignUps />
              </Suspense>
            )}
            {hasRole(user.roles, "site_editor") && <HomePosts />}
            {hasRole(user.roles, "attendance", "finance_viewer") && <HomeHeadcount />}
            {financesUrl && (
              <li>
                <LinkRow
                  href={financesUrl}
                  outside
                  title="Finances"
                  detail="Reimbursements, receipts, and reports"
                />
              </li>
            )}
          </ul>
        </section>

        <div className="space-y-12">
          {storage && (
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
          )}

          {isOwner && (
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
          )}

          {isOwner && (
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
          )}
        </div>
      </div>
    </div>
  );
}
