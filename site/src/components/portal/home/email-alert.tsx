import Link from "next/link";
import { MailWarningIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/portal/ui/button";
import { loadEmailOverview } from "@/lib/portal/email/queries";
import { emailAlert, type EmailAlert as Alert } from "@/lib/portal/email/summary";
import { reportPortalError } from "@/lib/portal/errors";

const TONES: Record<Alert["level"], string> = {
  warning: "text-info",
  critical: "text-destructive",
};

/** A notice on an owner's Home once either email limit passes 80%, linking to the Email screen. */
export function EmailAlert({ alert }: { alert: Alert }) {
  return (
    <section
      aria-labelledby="email-alert-heading"
      className="flex flex-col gap-4 rounded-lg bg-card p-5 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <MailWarningIcon className={cn("mt-0.5 size-5 shrink-0", TONES[alert.level])} aria-hidden />
        <div className="min-w-0 space-y-1">
          <h2 id="email-alert-heading" className="font-semibold">
            {alert.title}
          </h2>
          <p className="text-sm text-muted-foreground">{alert.text}</p>
        </div>
      </div>
      <Button asChild variant="outline">
        <Link href="/email">Open Email</Link>
      </Button>
    </section>
  );
}

/** Nothing below 80%, or when the counts don't load, since the Email screen shows that error. */
export async function HomeEmailAlert() {
  let alert: Alert | null;
  try {
    alert = emailAlert(await loadEmailOverview());
  } catch (error) {
    await reportPortalError("Home email alert", error);
    return null;
  }
  return alert ? <EmailAlert alert={alert} /> : null;
}
