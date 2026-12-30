import { Rail } from "@/components/portal/nav/rail";
import { Sidebar } from "@/components/portal/nav/sidebar";
import { TabBar } from "@/components/portal/nav/tab-bar";
import { TopBar } from "@/components/portal/nav/top-bar";
import type { NavUser } from "@/lib/portal/nav-items";

/**
 * All of them, with CSS showing what fits: the top bar and tabs on phones and
 * upright tablets, the rail on narrow PC windows, and the sidebar on wide
 * screens.
 */
export function PortalNav({ user }: { user: NavUser }) {
  return (
    <>
      <TopBar user={user} />
      <TabBar />
      <Rail user={user} />
      <Sidebar user={user} />
    </>
  );
}
