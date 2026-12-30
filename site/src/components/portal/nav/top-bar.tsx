"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { cn } from "cn";
import { AccountSheet } from "@/components/portal/nav/account-menu";
import { LogoMark } from "@/components/portal/logo-mark";
import { useNav, useOpenSearch } from "@/components/portal/nav/nav-actions";
import { canSearch, isActive, type NavUser } from "@/lib/portal/nav-items";
import { tuckBar } from "@/lib/portal/nav/scroll-bar";

const ROUND =
  "flex size-11 items-center justify-center rounded-full outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:bg-muted";

/** Whether the bar is out of the way: gone scrolling down, back the moment the page scrolls up. */
function useTucked(bar: React.RefObject<HTMLElement | null>, pathname: string): boolean {
  const [tucked, setTucked] = useState(false);
  const spot = useRef({ tucked: false, from: 0 });

  useEffect(() => {
    // A new page starts with the bar showing, wherever the last one was scrolled to.
    spot.current = { tucked: false, from: window.scrollY };
    function onScroll() {
      const page = document.documentElement;
      spot.current = tuckBar(
        spot.current,
        { y: window.scrollY, max: page.scrollHeight - window.innerHeight },
        bar.current?.offsetHeight ?? 0,
      );
      setTucked(spot.current.tucked);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [bar, pathname]);

  return tucked;
}

/**
 * The top of the screen on phones and upright tablets: the logo,
 * search, Activity, and the account. Search is a labeled pill, since it's also
 * the way to every screen without a tab. The bar slides away while reading down the page and
 * comes back on the first scroll up, or when something in it takes focus.
 */
export function TopBar({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const bar = useRef<HTMLElement>(null);
  const tucked = useTucked(bar, pathname);
  const nav = useNav();
  const openSearch = useOpenSearch();

  return (
    <header
      ref={bar}
      className={cn(
        "sticky top-0 z-30 flex items-center gap-1 bg-background px-5 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 transition-transform duration-200 ease-out focus-within:translate-y-0 motion-reduce:transition-none rail:hidden wide:hidden print:hidden!",
        tucked && "-translate-y-full",
      )}
    >
      <Link
        href={nav.home.href}
        aria-label={`SBC South Youth Portal, ${nav.home.label}`}
        className="shrink-0 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <LogoMark className="size-10" />
      </Link>
      {canSearch(nav) ? (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={openSearch}
          className="mx-2 flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-muted px-4 text-left text-base text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          <SearchIcon className="size-4.5 shrink-0" aria-hidden />
          <span className="truncate">Search or go to…</span>
        </button>
      ) : (
        <span className="flex-1" />
      )}
      {nav.shortcuts.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-label={item.label}
          aria-current={isActive(pathname, item) ? "page" : undefined}
          className={ROUND}
        >
          <item.icon className="size-5.5" aria-hidden />
        </Link>
      ))}
      <AccountSheet user={user} className={cn(ROUND, "ml-1")} />
    </header>
  );
}
