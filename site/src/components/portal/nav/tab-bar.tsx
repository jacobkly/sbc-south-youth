"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { AddButton } from "@/components/portal/nav/add-button";
import { useNav } from "@/components/portal/nav/nav-actions";
import { isActiveOnPhones, type NavItem } from "@/lib/portal/nav-items";

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <li className="min-w-0 flex-1">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className="flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-[min(0.8125rem,3.25vw)] leading-tight font-medium text-muted-foreground outline-none transition-[color,background-color,scale] focus-visible:ring-3 focus-visible:ring-ring active:scale-95 motion-reduce:active:scale-100 aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
      >
        <item.icon className="size-5.5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
        <span className="max-w-full truncate">{item.label}</span>
      </Link>
    </li>
  );
}

/**
 * The phone's main navigation: tabs on each side of a big plus, for people
 * who add things. Someone with only one screen gets no tab bar at all. Wide
 * screens get the sidebar and narrow PC windows the rail instead. It steps
 * aside while the keyboard is up, so the field being typed in has the little
 * room that's left, and comes back after.
 */
export function TabBar() {
  const pathname = usePathname();
  const nav = useNav();
  if (nav.tabs.left.length === 0) return null;

  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.5rem))] rail:hidden wide:hidden typing:hidden print:hidden!"
    >
      <ul className="pointer-events-auto mx-auto flex max-w-md items-center rounded-full border bg-popover p-1 shadow-lg shadow-black/10 dark:shadow-black/40">
        {nav.tabs.left.map((item) => (
          <Tab key={item.href} item={item} active={isActiveOnPhones(pathname, nav, item)} />
        ))}
        {nav.add.length > 0 && (
          <li className="shrink-0">
            <AddButton
              aria-label="Add"
              className="-my-4 flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground ring-6 ring-background outline-none transition-[scale] focus-visible:ring-ring active:scale-92 motion-reduce:active:scale-100"
            >
              <PlusIcon className="size-8" strokeWidth={2.25} aria-hidden />
            </AddButton>
          </li>
        )}
        {nav.tabs.right.map((item) => (
          <Tab key={item.href} item={item} active={isActiveOnPhones(pathname, nav, item)} />
        ))}
      </ul>
    </nav>
  );
}
