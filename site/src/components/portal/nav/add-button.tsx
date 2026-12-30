"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useNav, useOpenAdd } from "@/components/portal/nav/nav-actions";

/**
 * The plus. It opens the menu of things to add, or goes straight there when
 * there's only one. Nothing for people who don't add from it.
 */
export function AddButton(props: { className?: string; children: ReactNode; "aria-label"?: string }) {
  const { add } = useNav();
  const openAdd = useOpenAdd();
  if (add.length === 0) return null;
  if (add.length === 1) {
    return <Link href={add[0].href} {...props} aria-label={`Add ${add[0].label.toLowerCase()}`} />;
  }
  return <button type="button" aria-haspopup="dialog" onClick={openAdd} {...props} />;
}
