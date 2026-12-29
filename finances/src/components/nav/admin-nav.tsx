import type { NavUser } from "@/components/nav/nav-items";
import { Rail } from "@/components/nav/rail";
import { Sidebar } from "@/components/nav/sidebar";
import { TabBar } from "@/components/nav/tab-bar";
import { TopBar } from "@/components/nav/top-bar";

/**
 * All of them, with CSS showing what fits: the top bar and tabs on phones and
 * upright tablets, the rail on narrow PC windows, and the sidebar on wide
 * screens.
 */
export function AdminNav({ user }: { user: NavUser }) {
  return (
    <>
      <TopBar user={user} />
      <TabBar user={user} />
      <Rail user={user} />
      <Sidebar user={user} />
    </>
  );
}
