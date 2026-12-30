import { CircleCheckIcon, TriangleAlertIcon } from "lucide-react";
import { cn } from "cn";
import { LoadError } from "@/components/portal/load-error";
import { BackLink } from "@/components/portal/nav/back-link";
import { ROW_DETAIL, ROW_TITLE } from "@/components/portal/rows";
import { Skeleton } from "@/components/portal/ui/skeleton";
import { formatWeekdayDate, laDateOf } from "@/lib/dates";
import { reportPortalError } from "@/lib/portal/errors";
import type { UsageLevel } from "@/lib/portal/home/storage";
import { loadEmailOverview } from "@/lib/portal/email/queries";
import { emailHealth, type EmailOverview, type EmailUsage, type TemplateRow } from "@/lib/portal/email/summary";

const METER_COLORS: Record<UsageLevel, string> = {
  ok: "bg-foreground",
  warning: "bg-info",
  critical: "bg-destructive",
};

const LEVEL_TEXT: Record<UsageLevel, string> = {
  ok: "text-muted-foreground",
  warning: "text-info",
  critical: "text-destructive",
};

const count = new Intl.NumberFormat("en-US");

/** One limit: what's counted, out of what, and a meter that changes color at 80% and again at 95%. */
function Meter({ label, usage }: { label: string; usage: EmailUsage }) {
  const used = count.format(usage.used);
  const limit = count.format(usage.limit);
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0">
          <span className="text-2xl font-semibold tabular-nums">{used}</span>{" "}
          <span className="text-sm text-muted-foreground">
            of {limit} in the {label}
          </span>
        </p>
        <p className={cn("shrink-0 text-sm tabular-nums", LEVEL_TEXT[usage.level])}>{usage.percent}%</p>
      </div>
      <div
        role="meter"
        aria-label={`Emails in the ${label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(usage.percent, 100)}
        aria-valuetext={`${usage.percent}%, ${used} of ${limit}`}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", METER_COLORS[usage.level])}
          style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Whether anything is wrong, then today's and this month's emails against
 * Resend's free plan, what the limits are holding back, and whether owners
 * were warned this month.
 */
export function EmailQuota({ overview }: { overview: EmailOverview }) {
  const { day, month, note, warnedAt } = overview;
  const health = emailHealth(overview);
  const HealthIcon = health.level === "ok" ? CircleCheckIcon : TriangleAlertIcon;
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="flex items-start gap-2.5 text-xl font-semibold">
          <HealthIcon
            className={cn("mt-0.5 size-6 shrink-0", health.level === "ok" ? "text-good" : LEVEL_TEXT[health.level])}
            aria-hidden
          />
          {health.title}
        </p>
        {note && <p className="pl-8.5 text-muted-foreground">{note.text}</p>}
      </div>

      <Meter label="last 24 hours" usage={day} />
      <Meter label="last 31 days" usage={month} />

      <div className="space-y-1.5 text-sm text-muted-foreground">
        <p>
          Resend doesn&apos;t say when its day or month starts, so these count back from now. Sign-in codes get the
          last of the room, so nobody gets locked out.
        </p>
        {warnedAt && (
          <p>
            Owners got this month&apos;s warning email on{" "}
            <time dateTime={warnedAt}>{formatWeekdayDate(laDateOf(warnedAt))}</time>.
          </p>
        )}
      </div>
    </div>
  );
}

/** What each kind of email sent in the last 31 days, busiest first, with anything that went wrong. */
export function EmailTemplates({ templates }: { templates: TemplateRow[] }) {
  if (templates.length === 0) {
    return <p className="text-muted-foreground">Nothing has been sent in the last 31 days.</p>;
  }

  return (
    <ul className="space-y-1">
      {templates.map((row) => (
        <li key={row.template} className="flex items-baseline justify-between gap-4 py-2.5">
          <div className="min-w-0 space-y-0.5">
            <p className={cn("break-words", ROW_TITLE)}>{row.label}</p>
            {row.problems.length > 0 && (
              <p className={ROW_DETAIL}>
                {row.problems
                  .map((problem) => `${count.format(problem.emails)} ${problem.label.toLowerCase()}`)
                  .join(" · ")}
              </p>
            )}
          </div>
          <p className="shrink-0 text-right">
            <span className="font-semibold tabular-nums">{count.format(row.sent)}</span>{" "}
            <span className="text-sm text-muted-foreground">sent</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The screen's heading, shared with its loading screen. */
export function EmailHeader() {
  return (
    <header className="space-y-2">
      <BackLink fallbackHref="/system" fallbackLabel="System" />
      <h1 className="page-title">Email</h1>
      <p className="text-muted-foreground">
        Everything the portal, finances, and the site send, out of Resend&apos;s free 100 a day and 3,000 a month.
      </p>
    </header>
  );
}

export function EmailUsageSkeleton() {
  return (
    <div className="space-y-12">
      <EmailQuotaSkeleton />
      <div className="space-y-5">
        <h2 className="section-title">By kind</h2>
        <EmailTemplatesSkeleton />
      </div>
    </div>
  );
}

export function EmailQuotaSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading email use">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-2.5 w-full rounded-full" />
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-2.5 w-full rounded-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export function EmailTemplatesSkeleton() {
  return (
    <div className="space-y-1" aria-busy="true" aria-label="Loading emails by kind">
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center justify-between gap-4 py-2.5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-5 w-14" />
        </div>
      ))}
    </div>
  );
}

/** Loads the counts as the owner. A failure only hides these two sections, not the rest of the screen. */
export async function EmailUsageSections() {
  let overview: EmailOverview;
  try {
    overview = await loadEmailOverview();
  } catch (error) {
    await reportPortalError("Email use", error);
    return <LoadError text="Email use couldn't load." />;
  }

  return (
    <div className="space-y-12">
      <EmailQuota overview={overview} />
      <section aria-labelledby="templates-heading" className="space-y-5">
        <div className="space-y-1">
          <h2 id="templates-heading" className="section-title">
            By kind
          </h2>
          <p className="text-sm text-muted-foreground">The last 31 days. Bounced emails still count as sent.</p>
        </div>
        <EmailTemplates templates={overview.templates} />
      </section>
    </div>
  );
}
