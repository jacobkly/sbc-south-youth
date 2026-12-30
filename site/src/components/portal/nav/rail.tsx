"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon, SearchIcon } from "lucide-react";
import { AccountMenu } from "@/components/portal/nav/account-menu";
import { AddButton } from "@/components/portal/nav/add-button";
import { AppSwitcher } from "@/components/portal/nav/app-switcher";
import { useNav, useOpenSearch } from "@/components/portal/nav/nav-actions";
import { canSearch, isActive, type NavUser } from "@/lib/portal/nav-items";

const RAIL_ITEM =
  "flex w-18 flex-col items-center gap-1 rounded-xl py-2 text-xs leading-none font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:text-foreground";

/** Navigation on a PC window too narrow for the sidebar: a slim column of icons with short labels. */
export function Rail({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const nav = useNav();
  const openSearch = useOpenSearch();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-22 flex-col items-center gap-3 border-r bg-background py-3 rail:flex print:hidden!">
      <AppSwitcher destinations={user.destinations} compact />
      <AddButton
        aria-label="Add"
        className="flex size-13 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-[scale] focus-visible:ring-3 focus-visible:ring-ring active:scale-95 motion-reduce:active:scale-100"
      >
        <PlusIcon className="size-6" aria-hidden />
      </AddButton>
      {canSearch(nav) && (
        <button type="button" aria-haspopup="dialog" onClick={openSearch} className={RAIL_ITEM}>
          <SearchIcon className="size-5.5" aria-hidden />
          Search
        </button>
      )}
      <nav aria-label="Main" className="w-full flex-1 overflow-y-auto">
        <ul className="flex flex-col items-center gap-1">
          {nav.main.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item) ? "page" : undefined}
                className={`${RAIL_ITEM} text-center`}
              >
                <item.icon className="size-5.5" aria-hidden />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <AccountMenu user={user} compact />
    </aside>
  );
}
