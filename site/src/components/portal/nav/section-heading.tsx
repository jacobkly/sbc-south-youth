"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { useNav } from "@/components/portal/nav/nav-actions";
import { besideOnPhones, isActive } from "@/lib/portal/nav-items";

/**
 * A section's title. On a phone, a section without a tab of its own sits
 * beside its partner's title, one tap away, like Forms next to Events. With a
 * sidebar both are already in view. `quiet` leaves the title to screen
 * readers where the lit tab already says it, unless its partner is beside it.
 */
export function SectionHeading({ quiet = false }: { quiet?: boolean }) {
  const pathname = usePathname();
  const nav = useNav();
  const item = nav.main.find((section) => isActive(pathname, section)) ?? nav.home;
  const beside = besideOnPhones(nav, item);
  // With one place to go, a phone has no tabs to say where this is.
  const hidden = nav.tabs.left.length > 0 ? "sr-only" : "page-title wide:sr-only rail:sr-only";
  if (!beside) return <h1 className={quiet ? hidden : "page-title"}>{item.label}</h1>;

  const link = (
    <Link
      href={beside.href}
      className="page-title rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 rail:hidden wide:hidden"
    >
      {beside.label}
    </Link>
  );
  // The two keep their order whichever is open, so they work like a switch.
  const second = nav.main.indexOf(beside) > nav.main.indexOf(item);

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-5", quiet && "wide:sr-only rail:sr-only")}>
      {!second && link}
      <h1 className="page-title">{item.label}</h1>
      {second && link}
    </div>
  );
}
