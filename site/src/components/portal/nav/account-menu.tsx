"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsUpDownIcon, LogOutIcon } from "lucide-react";
import { cn } from "cn";
import { SignOutButton, useSignOut } from "@/components/portal/auth/sign-out-button";
import { AppTile, DestinationLink, DestinationMark } from "@/components/portal/nav/app-switcher";
import { useNav } from "@/components/portal/nav/nav-actions";
import { isActive, isActiveOnPhones, type NavUser } from "@/lib/portal/nav-items";
import { roleSummary } from "@/lib/portal/roles";
import { UserAvatar } from "@/components/portal/nav/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/portal/ui/dropdown-menu";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/portal/ui/sheet";

/**
 * The signed-in user, with Account, Settings, and Sign out. In the sidebar it
 * shows the name and role. In the rail it's just the picture, so the menu
 * names them.
 */
export function AccountMenu({ user, compact = false }: { user: NavUser; compact?: boolean }) {
  const { pending, signOut } = useSignOut();
  const pathname = usePathname();
  const { menu } = useNav();
  const here = menu.some((item) => isActive(pathname, item));
  const roles = roleSummary(user.roles);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={compact ? `Account menu for ${user.name}` : undefined}
        className={cn(
          "flex items-center rounded-2xl outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring data-[state=open]:bg-muted",
          compact ? "size-13 justify-center rounded-full" : "w-full gap-3 p-2 text-left",
          here && "bg-muted",
        )}
      >
        <UserAvatar name={user.name} path={user.avatarPath} className="size-10" />
        {!compact && (
          <>
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block truncate text-base font-medium">{user.name}</span>
              <span className="block truncate text-sm text-muted-foreground">{roles}</span>
            </span>
            <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={compact ? "right" : "top"} align={compact ? "end" : "start"} className="min-w-56">
        {compact && (
          <>
            <DropdownMenuLabel className="leading-snug">
              <span className="block truncate text-base font-medium text-foreground">{user.name}</span>
              <span className="block truncate text-sm font-normal text-muted-foreground">{roles}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}
        {menu.map((item) => (
          <DropdownMenuItem key={item.href} asChild>
            <Link href={item.href}>
              <item.icon aria-hidden />
              {item.label}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            // Keeps the menu open to show "Signing out…" until the page changes.
            event.preventDefault();
            void signOut();
          }}
        >
          <LogOutIcon aria-hidden />
          {pending ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const SHEET_LINK =
  "flex min-h-13 items-center gap-4 rounded-2xl px-3 py-2 text-lg font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:bg-muted";

/** The picture in the phone's top bar. It opens sections with no other place on a phone, Account, Settings, the other apps, and Sign out. */
export function AccountSheet({ user, className }: { user: NavUser; className?: string }) {
  const pathname = usePathname();
  const nav = useNav();
  const elsewhere = user.destinations.filter((destination) => destination.key !== "portal");

  return (
    <Sheet>
      <SheetTrigger aria-label={`Account menu for ${user.name}`} className={className}>
        <UserAvatar name={user.name} path={user.avatarPath} className="size-10" />
      </SheetTrigger>
      <ResponsiveSheetContent>
        <SheetHeader className="flex-row items-center gap-4">
          <UserAvatar name={user.name} path={user.avatarPath} className="size-14 text-lg" />
          <div className="min-w-0">
            <SheetTitle className="truncate">{user.name}</SheetTitle>
            <SheetDescription>{roleSummary(user.roles)}</SheetDescription>
          </div>
        </SheetHeader>
        <ul className="px-3">
          {[...nav.phoneMenu, ...nav.menu].map((item) => (
            <li key={item.href}>
              <SheetClose asChild>
                <Link
                  href={item.href}
                  aria-current={isActiveOnPhones(pathname, nav, item) ? "page" : undefined}
                  className={SHEET_LINK}
                >
                  <item.icon className="size-5.5 text-muted-foreground" aria-hidden />
                  {item.label}
                </Link>
              </SheetClose>
            </li>
          ))}
        </ul>
        {elsewhere.length > 0 && (
          <section aria-labelledby="switch-to" className="px-3">
            <h3 id="switch-to" className="px-3 pb-1 text-sm text-muted-foreground">
              Switch to
            </h3>
            <ul>
              {elsewhere.map((destination) => (
                <li key={destination.key}>
                  <DestinationLink destination={destination} className={SHEET_LINK}>
                    <AppTile app={destination.key} />
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="block">{destination.name}</span>
                      <span className="block text-sm font-normal text-muted-foreground">{destination.description}</span>
                    </span>
                    <DestinationMark app={destination.key} />
                  </DestinationLink>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="px-5">
          <SignOutButton variant="secondary" size="lg" className="w-full" />
        </div>
      </ResponsiveSheetContent>
    </Sheet>
  );
}
