import { cn } from "cn";
import { LoadError } from "@/components/portal/load-error";
import { Busy, RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { ROW_DETAIL, ROW_TITLE, StatusWord } from "@/components/portal/rows";
import { formatDayLabel, formatTime, laDateOf } from "@/lib/dates";
import { loadEmailProblems, type EmailProblem } from "@/lib/portal/email/queries";
import { PROBLEMS, templateLabel } from "@/lib/portal/email/summary";
import { reportPortalError } from "@/lib/portal/errors";

const STATUS_LABELS = Object.fromEntries(PROBLEMS.map(({ status, label }) => [status, label])) as Record<
  EmailProblem["status"],
  string
>;

/** The newest emails that failed, bounced or were marked as spam, with Resend's reason when it gave one. */
export function EmailProblems({ problems }: { problems: EmailProblem[] }) {
  if (problems.length === 0) {
    return <p className="text-muted-foreground">No failures, bounces, or spam reports in the last 31 days.</p>;
  }

  return (
    <ul className="space-y-3">
      {problems.map((problem) => (
        <li key={problem.id} className="space-y-1 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className={ROW_TITLE}>
              {templateLabel(problem.template)}
              {problem.env === "staging" && <span className="font-normal text-muted-foreground"> · Staging</span>}
            </p>
            <StatusWord tone={problem.status === "failed" ? "info" : "destructive"}>
              {STATUS_LABELS[problem.status]}
            </StatusWord>
          </div>
          <p className={cn("break-all", ROW_DETAIL)}>{problem.toAddress ?? "Address cleared"}</p>
          {problem.error && <p className="line-clamp-3 text-sm break-words">{problem.error}</p>}
          <p className={ROW_DETAIL}>
            <time dateTime={problem.createdAt}>
              {formatDayLabel(laDateOf(problem.createdAt))} at {formatTime(problem.createdAt)}
            </time>
          </p>
        </li>
      ))}
    </ul>
  );
}

export function EmailListSkeleton({ label }: { label: string }) {
  return (
    <Busy label={label}>
      <RowsSkeleton count={2} />
    </Busy>
  );
}

/** Loads the newest problems as the owner. A failure only hides this section. */
export async function RecentProblems() {
  let problems: EmailProblem[];
  try {
    problems = await loadEmailProblems();
  } catch (error) {
    await reportPortalError("Email problems", error);
    return <LoadError text="Recent problems couldn't load." />;
  }
  return <EmailProblems problems={problems} />;
}
