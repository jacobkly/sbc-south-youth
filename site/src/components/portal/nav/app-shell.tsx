import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { cn } from "cn";
import { AccountTheme } from "@/components/portal/account-theme";
import { NavProvider } from "@/components/portal/nav/nav-actions";
import { PortalNav } from "@/components/portal/nav/portal-nav";
import { RefreshOnHistory } from "@/components/portal/nav/refresh-on-history";
import { readPortalEnv } from "@/lib/env";
import { getCurrentUser, needsCode } from "@/lib/portal/auth/current-user";
import { destinationsFor, destinationUrls } from "@/lib/portal/destinations";
import type { NavUser } from "@/lib/portal/nav-items";
import { canUsePortal } from "@/lib/portal/roles";
import { parseSavedTheme } from "@/lib/portal/theme";

/**
 * Role gate and navigation for every signed-in screen. This is a UX gate:
 * RLS already hides the data from anyone without the right role.
 */
export async function AppShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  // Someone without a portal role gets a page of their own, so no portal
  // page ever renders for them.
  if (!user || !canUsePortal(user)) redirect("/no-access");
  // An owner with an authenticator app enters a code from it first. Signing
  // in usually goes there directly; this catches anyone who skipped ahead.
  if (user.roles.includes("owner") && (await needsCode())) redirect("/mfa");

  const staging = readPortalEnv().appEnv === "staging";
  // Finances shows up in the app switcher only for people who can use it.
  const destinations = destinationsFor(user, destinationUrls(), "portal");
  return (
    <>
      {/* First, so its script applies the account's theme before the page paints. */}
      <AccountTheme userId={user.id} theme={parseSavedTheme(user.theme)} readOnly={staging} />
      <ShellLayout
        user={{ roles: user.roles, name: user.full_name, avatarPath: user.avatar_path, destinations }}
        staging={staging}
      >
        {children}
      </ShellLayout>
    </>
  );
}

/**
 * The navigation and page frame. The page is centered, and gets wider with the
 * screen while always leaving room at the sides, so a big monitor shows more
 * without running edge to edge. Pages lay out in columns with `@4xl/main:` and
 * wider container queries. On phones the bottom padding keeps content clear of
 * the tab bar.
 */
export function ShellLayout({ user, staging, children }: { user: NavUser; staging: boolean; children: ReactNode }) {
  return (
    <div className="min-h-dvh rail:pl-22 wide:pl-68 print:p-0!">
      <NavProvider user={user}>
        <PortalNav user={user} />
        <RefreshOnHistory />
        <main className="@container/main mx-auto w-full max-w-[clamp(80rem,50vw,100rem)] px-5 pt-3 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-8 rail:py-8 wide:px-10 wide:py-10 print:max-w-none! print:p-0!">
          {staging && <StagingBanner />}
          {children}
        </main>
      </NavProvider>
    </div>
  );
}

/** Staging shows real data, so say plainly that nothing here saves. */
function StagingBanner() {
  return (
    <aside aria-label="Staging" className="mb-8 rounded-lg bg-muted px-4 py-3 text-sm">
      <p>
        <span className="font-semibold text-review">Staging.</span> This copy of the portal is for checking changes. It shows
        real data, but it can&apos;t save anything.
      </p>
    </aside>
  );
}

/**
 * A form that puts something beside it once there's room, like an event and
 * its preview. Narrower than that, it's the same as NarrowPage.
 */
export function SplitPage({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-3xl @5xl/main:max-w-[80rem]", className)}>{children}</div>;
}

/** Keeps forms and settings in a readable column, centered in the wide frame. */
export function NarrowPage({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-3xl", className)}>{children}</div>;
}
