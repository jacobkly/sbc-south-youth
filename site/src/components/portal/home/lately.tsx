import { LatelyList } from "@/components/portal/activity/activity-feed";
import { LoadError } from "@/components/portal/load-error";
import { RowsSkeleton } from "@/components/portal/loading/page-skeletons";
import { todayInLA } from "@/lib/dates";
import { readPortalEnv } from "@/lib/env";
import { buildActivityDays, type DayView } from "@/lib/portal/activity/feed";
import { activityQuery, DEFAULT_ACTIVITY_FILTERS, scopesFor } from "@/lib/portal/activity/filters";
import { loadActivity, loadFeedLookups, loadPeopleNames } from "@/lib/portal/activity/queries";
import type { PortalUser } from "@/lib/portal/auth/current-user";
import { reportPortalError } from "@/lib/portal/errors";
import { canUseFinances } from "@/lib/portal/roles";

/** Enough to see who's been at work. Activity has the rest. */
const SHOWN = 6;

/** The newest things people did, across whatever this person can see. */
export async function HomeLately({ user }: { user: PortalUser }) {
  const visible = scopesFor(user.roles);
  const today = todayInLA();
  let days: DayView[];
  try {
    const [{ rows }, names] = await Promise.all([
      loadActivity(activityQuery(DEFAULT_ACTIVITY_FILTERS, visible), null, today),
      loadPeopleNames(),
    ]);
    days = buildActivityDays(rows, {
      meId: user.id,
      names,
      ...(await loadFeedLookups(rows)),
      financesUrl: canUseFinances(user.roles) ? readPortalEnv().financesUrl : null,
      canOpenPeople: user.roles.includes("owner"),
      today,
    });
  } catch (error) {
    await reportPortalError("Home activity", error);
    return <LoadError text="Activity couldn't load." />;
  }

  const entries = days
    .flatMap((day) => day.entries.map((entry) => ({ entry, at: day.date === today ? entry.time : day.label })))
    .slice(0, SHOWN);
  if (entries.length === 0) return <p className="text-muted-foreground">Nothing yet.</p>;
  return <LatelyList entries={entries} />;
}

export function LatelySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading activity">
      <RowsSkeleton count={4} />
    </div>
  );
}
