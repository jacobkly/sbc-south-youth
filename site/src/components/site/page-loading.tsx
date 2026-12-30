"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { onNavigationStart } from "@/lib/navigation-start";
import { MARK_CROSS, MARK_RIBBON } from "./logo";
import s from "./page-loading.module.css";

/** Most pages open sooner than this, so the mark never flashes by on a good connection. */
const SLOW_MS = 300;

/**
 * Our mark on a dark screen while the next page is slow to come.
 *
 * This isn't a loading.tsx, since that would send a 200 before an event
 * page knows whether the event exists, and a missing one needs a real 404.
 */
export function PageLoading() {
  const pathname = usePathname();
  const [slow, setSlow] = useState(false);

  // Starts over on each page, so arriving always clears it.
  useEffect(() => {
    let timer: number | undefined;
    const stop = onNavigationStart((next) => {
      window.clearTimeout(timer);
      // Back to where they are, like a second tap that changes their mind.
      if (next === pathname) setSlow(false);
      else timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    });
    return () => {
      stop();
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [pathname]);

  return (
    <div className={s.cover} data-on={slow || undefined}>
      <svg viewBox="0 0 334 363" className={s.mark} aria-hidden="true" focusable="false">
        <path d={MARK_RIBBON} className={s.ribbon} />
        <path d={MARK_CROSS} />
      </svg>
      <p role="status" className="sr-only">
        {slow ? "Loading" : ""}
      </p>
    </div>
  );
}
