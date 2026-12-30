import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { HomeComing, HomeEvents } from "@/components/portal/home/events-card";
import { HomeHeadcount } from "@/components/portal/home/headcount-card";
import { HomeLately, LatelySkeleton } from "@/components/portal/home/lately";
import { HomeMessages } from "@/components/portal/home/messages-card";
import { HomeSignUps } from "@/components/portal/home/sign-ups-card";
import { HomeSystemNotice } from "@/components/portal/home/system-attention";
import { SectionHeading } from "@/components/portal/nav/section-heading";
import { LinkRow } from "@/components/portal/rows";
import { SectionLink } from "@/components/portal/section-link";
import { readPortalEnv } from "@/lib/env";
import { scopesFor } from "@/lib/portal/activity/filters";
import { getCurrentUser } from "@/lib/portal/auth/current-user";
import { navFor } from "@/lib/portal/nav-items";
import { canUseFinances, hasRole } from "@/lib/portal/roles";

export const metadata: Metadata = {
  title: "Home",
};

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
  const lately = scopesFor(user.roles).length > 0;

  return (
    <div className="space-y-12">
      <SectionHeading quiet />

      {isOwner && (
        <Suspense fallback={null}>
          <HomeSystemNotice />
        </Suspense>
      )}

      {/* What's waiting comes first, and what people have been doing sits beside it on a PC. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:gap-x-16">
        <div className="space-y-12">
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
              {hasRole(user.roles, "site_editor") && <HomeEvents />}
              {hasRole(user.roles, "attendance", "finance_viewer") && (
                <HomeHeadcount canEdit={hasRole(user.roles, "attendance")} />
              )}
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

          {hasRole(user.roles, "site_editor") && (
            <Suspense fallback={null}>
              <HomeComing />
            </Suspense>
          )}
        </div>

        {lately && (
          <section aria-labelledby="lately-heading" className="space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="lately-heading" className="section-title">
                Lately
              </h2>
              <SectionLink href="/activity">All activity</SectionLink>
            </div>
            <Suspense fallback={<LatelySkeleton />}>
              <HomeLately user={user} />
            </Suspense>
          </section>
        )}
      </div>
    </div>
  );
}
