import { EmailListSkeleton } from "@/components/portal/email/email-problems";
import { EmailHeader, EmailUsageSkeleton } from "@/components/portal/email/email-usage";

// Shown at once when an owner opens Email from another portal page.
export default function EmailLoading() {
  return (
    <div className="space-y-10">
      <EmailHeader />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-2 @4xl/main:gap-x-16">
        <EmailUsageSkeleton />
        <div className="space-y-12">
          <div className="space-y-5">
            <h2 className="section-title">Recent problems</h2>
            <EmailListSkeleton label="Loading recent problems" />
          </div>
          <div className="space-y-5">
            <h2 className="section-title">Blocked addresses</h2>
            <EmailListSkeleton label="Loading blocked addresses" />
          </div>
        </div>
      </div>
    </div>
  );
}
