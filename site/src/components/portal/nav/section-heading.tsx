"use client";

import { usePathname } from "next/navigation";
import { useNav } from "@/components/portal/nav/nav-actions";
import { isActive } from "@/lib/portal/nav-items";

/** A section's title. `quiet` leaves it to screen readers where the lit tab already says it. */
export function SectionHeading({ quiet = false }: { quiet?: boolean }) {
  const pathname = usePathname();
  const nav = useNav();
  const item = nav.main.find((section) => isActive(pathname, section)) ?? nav.home;
  // With one place to go, a phone has no tabs to say where this is.
  const hidden = nav.tabs.left.length > 0 ? "sr-only" : "page-title wide:sr-only rail:sr-only";
  return <h1 className={quiet ? hidden : "page-title"}>{item.label}</h1>;
}
