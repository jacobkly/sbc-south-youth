"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNavActions } from "@/components/nav/nav-actions";
import { isActive, type Nav } from "@/components/nav/nav-items";

/**
 * The plus. For owners it opens the menu of things to add. For anyone else
 * who can start a request it goes straight there. Nothing for people who
 * only look.
 */
export function AddButton({ nav, ...props }: { nav: Nav } & Pick<ComponentProps<"button">, "className" | "children" | "aria-label">) {
  const pathname = usePathname();
  const { openAdd } = useNavActions();

  if (!nav.create) return null;
  if (nav.addMenu) return <button type="button" aria-haspopup="dialog" onClick={openAdd} {...props} />;
  return <Link href={nav.create.href} aria-current={isActive(pathname, nav.create.href) ? "page" : undefined} {...props} />;
}
