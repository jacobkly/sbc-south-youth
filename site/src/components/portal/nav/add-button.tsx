"use client";

import type { ComponentProps } from "react";
import { useNav, useOpenAdd } from "@/components/portal/nav/nav-actions";

/** The plus, which opens the menu of things to add. Nothing for people who don't add from it. */
export function AddButton(props: Pick<ComponentProps<"button">, "className" | "children" | "aria-label">) {
  const nav = useNav();
  const openAdd = useOpenAdd();
  if (nav.add.length === 0) return null;
  return <button type="button" aria-haspopup="dialog" onClick={openAdd} {...props} />;
}
