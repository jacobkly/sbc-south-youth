import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { cn } from "cn";
import { AccountTheme } from "@/components/account-theme";
import { AdminNav } from "@/components/nav/admin-nav";
import { NavActionsProvider } from "@/components/nav/nav-actions";
import { navFor, type NavUser } from "@/components/nav/nav-items";
import { NoAccess } from "@/components/nav/no-access";
import { RefreshOnHistory } from "@/components/nav/refresh-on-history";
import { getCurrentUser, needsCode } from "@/lib/auth/current-user";
import { type AppArea, canUseArea, financeRoleLabel } from "@/lib/auth/roles";
import { destinationsFor, destinationUrls } from "@/lib/destinations";
import { parseSavedTheme } from "@/lib/theme";

/**
 * Role gate and navigation for every signed-in screen, for one area of the
 * app. This is a UX gate: RLS already hides the data from anyone without
 * the role for it.
 */
export async function AppShell({ area, children }: { area: AppArea; children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user || !canUseArea(user, area)) {
    // Someone with another part of the app gets a way back to it, and
    // someone who only uses the portal gets a way there.
    const home = user && canUseArea(user, "account") ? navFor(navUserFrom(user)).home : null;
    const portal = user && !home ? destinationsFor(user, destinationUrls()).find((d) => d.key === "portal") : null;
    return (
      <NoAccess
        email={user?.email ?? null}
        home={home && { href: home.href, label: home.label }}
        portalUrl={portal?.href ?? null}
      />
    );
  }
  // An owner with an authenticator app enters a code from it first. Signing
  // in usually goes there directly; this catches anyone who skipped ahead.
  if (user.roles.includes("owner") && (await needsCode())) redirect("/mfa");

  return (
    <>
      {/* First, so its script applies the account's theme before the page paints. */}
      <AccountTheme userId={user.id} theme={parseSavedTheme(user.theme)} />
      <ShellLayout user={navUserFrom(user)}>{children}</ShellLayout>
    </>
  );
}

function navUserFrom(user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>): NavUser {
  return {
    id: user.id,
    role: user.role,
    requester: user.roles.includes("finance_requester"),
    roleLabel: financeRoleLabel(user.roles),
    name: user.full_name,
    avatarPath: user.avatar_path,
    destinations: destinationsFor(user, destinationUrls()),
  };
}

/**
 * The navigation and page frame. The page is centered, and gets wider with the
 * screen while always leaving room at the sides, so a big monitor shows more
 * without running edge to edge. Pages lay out in columns with `@4xl/main:` and
 * wider container queries. On phones the bottom padding keeps content clear of
 * the tab bar.
 */
export function ShellLayout({ user, children }: { user: NavUser; children: ReactNode }) {
  return (
    <div className="min-h-dvh rail:pl-22 wide:pl-68">
      <NavActionsProvider user={user}>
        <AdminNav user={user} />
        <RefreshOnHistory />
        <main className="@container/main mx-auto w-full max-w-[clamp(80rem,68vw,140rem)] px-5 pt-3 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-8 rail:py-8 wide:px-10 wide:py-10">
          {children}
        </main>
      </NavActionsProvider>
    </div>
  );
}

/** Keeps forms and settings in a readable column, centered in the wide frame. */
export function NarrowPage({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-3xl", className)}>{children}</div>;
}
