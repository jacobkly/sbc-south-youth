import { MARK_CROSS, MARK_RIBBON } from "@/components/site/logo";
import { LOGO } from "@/lib/portal/install";
import { cn } from "@/lib/portal/utils";

/**
 * The SBC logo on a dark tile, like an app icon. Decorative: the name always
 * sits beside it. A light ring keeps the tile's edge on dark themes.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-neutral-950 shadow-sm ring-1 ring-black/10 dark:ring-white/25",
        className,
      )}
    >
      <svg viewBox={`0 0 ${LOGO.width} ${LOGO.height}`} className="h-3/5 w-auto" fill="#fff">
        <path d={MARK_RIBBON} />
        <path d={MARK_CROSS} />
      </svg>
    </span>
  );
}
