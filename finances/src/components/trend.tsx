import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import type { Trend } from "@/lib/dashboard/summary";

/** An arrow for which way an amount went. Up isn't always good, so it has no color of its own. */
export function TrendIcon({ direction }: { direction: Trend["direction"] }) {
  const className = "size-4 shrink-0";
  if (direction === "up") return <TrendingUpIcon className={className} aria-hidden />;
  if (direction === "down") return <TrendingDownIcon className={className} aria-hidden />;
  return <MinusIcon className={className} aria-hidden />;
}
