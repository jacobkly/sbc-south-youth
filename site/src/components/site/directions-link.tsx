"use client";

import type { MouseEvent } from "react";
import { directionsUrl, isAppleMobile } from "@/lib/directions";
import { textLinkClasses } from "./text-link";

/**
 * Opens directions to an address: Apple Maps on an iPhone or iPad, Google
 * Maps everywhere else. The link works without JS; the tap swaps in Apple
 * Maps just before it opens, so the server and browser render the same.
 */
export function DirectionsLink({ address }: { address: string }) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (isAppleMobile(navigator)) event.currentTarget.href = directionsUrl(address, "apple");
  }

  return (
    <a href={directionsUrl(address, "google")} onClick={handleClick} className={textLinkClasses}>
      Get directions
    </a>
  );
}
