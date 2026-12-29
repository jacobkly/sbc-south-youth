"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon, SearchIcon } from "lucide-react";
import { AccountMenu } from "@/components/nav/account-menu";
import { AddButton } from "@/components/nav/add-button";
import { AppSwitcher } from "@/components/nav/app-switcher";
import { useNavActions } from "@/components/nav/nav-actions";
import { isActive, navFor, type NavUser } from "@/components/nav/nav-items";

const RAIL_ITEM =
  "flex w-18 flex-col items-center gap-1 rounded-xl py-2 text-xs leading-none font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:text-foreground";

/** Navigation on a PC window too narrow for the sidebar: a slim column of icons with short labels. */
export function Rail({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const { openSearch } = useNavActions();
  const nav = navFor(user);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-22 flex-col items-center gap-3 border-r bg-background py-3 rail:flex">
      <AppSwitcher destinations={user.destinations} compact />
      <AddButton
        nav={nav}
        aria-label={nav.addMenu ? "Add" : "New request"}
        className="flex size-13 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-[scale] focus-visible:ring-3 focus-visible:ring-ring active:scale-95 motion-reduce:active:scale-100"
      >
        <PlusIcon className="size-6" aria-hidden />
      </AddButton>
      <nav aria-label="Main" className="w-full flex-1 overflow-y-auto">
        <ul className="flex flex-col items-center gap-1">
          {nav.search && (
            <li>
              <button type="button" aria-haspopup="dialog" onClick={openSearch} className={RAIL_ITEM}>
                <SearchIcon className="size-5.5" aria-hidden />
                Search
              </button>
            </li>
          )}
          {nav.main.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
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
