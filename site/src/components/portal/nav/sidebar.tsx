"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon, SearchIcon } from "lucide-react";
import { AccountMenu } from "@/components/portal/nav/account-menu";
import { AddButton } from "@/components/portal/nav/add-button";
import { AppSwitcher } from "@/components/portal/nav/app-switcher";
import { useNav, useOpenSearch } from "@/components/portal/nav/nav-actions";
import { canSearch, isActive, type NavUser } from "@/lib/portal/nav-items";

/**
 * Navigation on wide screens: PCs, and tablets held sideways. Narrower PC
 * windows get the rail, and phones the top bar and tabs.
 */
export function Sidebar({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const nav = useNav();
  const openSearch = useOpenSearch();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-68 flex-col border-r bg-background px-4 py-5 wide:flex print:hidden!">
      <AppSwitcher destinations={user.destinations} />

      <AddButton className="mt-5 flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground outline-none transition-[scale,opacity] hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] motion-reduce:active:scale-100">
        <PlusIcon className="size-5" aria-hidden />
        Add
      </AddButton>

      {canSearch(nav) && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={openSearch}
          className="mt-3 flex min-h-11 w-full shrink-0 items-center gap-3 rounded-full bg-muted px-4 text-left text-base text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        >
          <SearchIcon className="size-4.5 shrink-0" aria-hidden />
          Search or go to…
        </button>
      )}

      <nav aria-label="Main" className="mt-5 flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {nav.main.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item) ? "page" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-xl px-4 text-[1.0625rem] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
              >
                <item.icon className="size-5 shrink-0" aria-hidden />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="pt-4">
        <AccountMenu user={user} />
      </div>
    </aside>
  );
}
