import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlockedSection } from "@/components/portal/email/blocked-section";
import { EmailListSkeleton, RecentProblems } from "@/components/portal/email/email-problems";
import { EmailHeader, EmailUsageSections, EmailUsageSkeleton } from "@/components/portal/email/email-usage";
import { getCurrentUser } from "@/lib/portal/auth/current-user";

export const metadata: Metadata = {
  title: "Email",
};

export default async function EmailPage() {
  // Only owners see how email is used. RLS and email_summary() check again.
  const me = await getCurrentUser();
  if (!me?.roles.includes("owner")) notFound();

  return (
    <div className="space-y-10">
      <EmailHeader />

      {/* On a PC, how much is used on the left, and what went wrong on the right. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16">
        <Suspense fallback={<EmailUsageSkeleton />}>
          <EmailUsageSections />
        </Suspense>

        <div className="space-y-12">
          <section aria-labelledby="problems-heading" className="space-y-5">
            <div className="space-y-1">
              <h2 id="problems-heading" className="section-title">
                Recent problems
              </h2>
              <p className="text-sm text-muted-foreground">
                The newest emails that failed, bounced, or were marked as spam.
              </p>
            </div>
            <Suspense fallback={<EmailListSkeleton label="Loading recent problems" />}>
              <RecentProblems />
            </Suspense>
          </section>

          <section aria-labelledby="blocked-heading" className="space-y-5">
            <div className="space-y-1">
              <h2 id="blocked-heading" className="section-title">
                Blocked addresses
              </h2>
              <p className="text-sm text-muted-foreground">
                Nothing is sent to an address that bounced or was marked as spam. Unblock one once it&apos;s fixed.
              </p>
            </div>
            <Suspense fallback={<EmailListSkeleton label="Loading blocked addresses" />}>
              <BlockedSection />
            </Suspense>
          </section>
        </div>
      </div>
    </div>
  );
}
