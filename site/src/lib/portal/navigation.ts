/** A page an in-app back button can return to. */
export type BackTarget = {
  /** How far back it is. More than 1 when this page is in history more than once in a row. */
  steps: number;
  /** Its path and query, e.g. "/activity?who=site". */
  href: string;
};

const PAGE_LABELS: Record<string, string> = {
  "/": "Home",
  "/events": "Events",
  "/events/new": "New event",
  "/calendar": "Calendar",
  "/attendance": "Attendance",
  "/messages": "Messages",
  "/forms": "Forms",
  "/system": "System",
  "/system/email": "Email",
  "/people": "People",
  "/people/invite": "Invite",
  "/activity": "Activity",
  "/settings": "Settings",
  "/account": "Account",
};

/** One record's page, or a page inside it. The first that matches names it. */
const RECORD_LABELS: [RegExp, string][] = [
  [/^\/events\/[^/]+$/, "Event"],
  [/^\/messages\/[^/]+$/, "Message"],
  [/^\/people\/[^/]+$/, "Person"],
  [/^\/forms\/person\/[^/]+$/, "Sign-up"],
  [/^\/forms\/person\/[^/]+\/edit$/, "Edit answers"],
  [/^\/forms\/[^/]+$/, "Forms"],
  [/^\/forms\/[^/]+\/settings$/, "Sign-up settings"],
  [/^\/forms\/[^/]+\/add$/, "Add someone"],
  [/^\/forms\/[^/]+\/print$/, "Print list"],
];

/** Everything else on this host, like sign-in and the draft preview, isn't a page to go back to. */
function isAppPath(pathname: string): boolean {
  return pageLabel(pathname) !== "Back";
}

/** A short name for a page of the portal, shown on a back button, e.g. "Home". */
export function pageLabel(pathname: string): string {
  return PAGE_LABELS[pathname] ?? RECORD_LABELS.find(([path]) => path.test(pathname))?.[1] ?? "Back";
}

/**
 * The page before this one in the tab's history, when it's a page of the
 * portal. Earlier copies of this same page are skipped, since saving an edit
 * leaves one behind, so back never lands on the page you're already on.
 *
 * `urls` is the tab's history, oldest first, and `index` is where this page is.
 */
export function findBackTarget(urls: readonly (string | null)[], index: number): BackTarget | null {
  const current = urls[index];
  if (current == null) return null;

  for (let at = index - 1; at >= 0; at--) {
    const url = urls[at];
    if (url === current) continue;
    if (url == null) return null;

    const { pathname, search } = new URL(url);
    return isAppPath(pathname) ? { steps: index - at, href: pathname + search } : null;
  }

  return null;
}
