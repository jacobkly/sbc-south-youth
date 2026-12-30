import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/portal/ui/button";
import { loadEmailOverview } from "@/lib/portal/email/queries";
import { emailAlert } from "@/lib/portal/email/summary";
import { reportPortalError } from "@/lib/portal/errors";
import { systemAttention, type Attention } from "@/lib/portal/home/attention";
import { backupStatus } from "@/lib/portal/home/backup";
import { loadErrors, loadLastBackup, loadStorage } from "@/lib/portal/home/queries";

const TONES: Record<Attention["level"], string> = {
  warning: "text-info",
  critical: "text-destructive",
};

/** One notice for everything on System that needs a look, so they never stack. */
export function SystemNotice({ attention }: { attention: Attention }) {
  return (
    <section
      aria-labelledby="system-notice-heading"
      className="flex flex-col gap-4 rounded-lg bg-card p-5 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <TriangleAlertIcon className={cn("mt-0.5 size-5 shrink-0", TONES[attention.level])} aria-hidden />
        <div className="min-w-0 space-y-1">
          <h2 id="system-notice-heading" className="font-semibold">
            Worth a look
          </h2>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {attention.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
      <Button asChild variant="outline">
        <Link href="/system">Open System</Link>
      </Button>
    </section>
  );
}

/** What a part says, or null when it doesn't load. System shows that error with a way to try again. */
async function orNull<T>(source: string, load: Promise<T>): Promise<T | null> {
  try {
    return await load;
  } catch (error) {
    await reportPortalError(source, error);
    return null;
  }
}

/** Nothing at all while email, storage, backups, and errors are fine. */
export async function HomeSystemNotice() {
  const now = new Date();
  const [email, storage, backup, errors] = await Promise.all([
    orNull("Home email alert", loadEmailOverview().then(emailAlert)),
    orNull("Home storage", loadStorage()),
    orNull(
      "Home backups",
      loadLastBackup().then((report) => backupStatus(report, now)),
    ),
    orNull("Home errors", loadErrors(now)),
  ]);
  const attention = systemAttention({ email, storage, backup, errors }, now);
  return attention ? <SystemNotice attention={attention} /> : null;
}
