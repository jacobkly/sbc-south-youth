"use client";

import type { MouseEvent } from "react";
import { directionsUrl, isAppleMobile } from "@/lib/directions";
import { OutLink } from "./out-link";
import { textLinkClasses } from "./text-link";

/**
 * Opens directions to an address: Apple Maps on an iPhone or iPad, Google
 * Maps everywhere else. The link works without JS; the tap swaps in Apple
 * Maps just before it opens, so the server and browser render the same.
 */
export function DirectionsLink({ address }: { address: string }) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!isAppleMobile(navigator)) return;
    event.currentTarget.href = directionsUrl(address, "apple");
    // The Maps app opens on its own, so a new tab would only be left behind empty.
    event.currentTarget.target = "_self";
  }

  return (
    <OutLink href={directionsUrl(address, "google")} onClick={handleClick} className={textLinkClasses}>
      Get directions
    </OutLink>
  );
}
