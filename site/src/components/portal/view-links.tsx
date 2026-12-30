import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";

export type ViewLink = {
  key: string;
  href: string;
  label: ReactNode;
  current: boolean;
  /** How many it holds, quietly after the name. */
  count?: number;
};

const FOCUS = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** The parts of one screen, as underlined words. The same look as the text tabs. */
export function TextLinks({
  label,
  links,
  className,
  onSelect,
}: {
  label: string;
  links: ViewLink[];
  className?: string;
  /** Runs as any of them is pressed, for a client component that keeps something else to clear. */
  onSelect?: () => void;
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "-mx-5 max-w-[calc(100%+2.5rem)] overflow-x-auto px-5 [scrollbar-width:none] sm:-mx-1 sm:max-w-[calc(100%+0.5rem)] sm:px-1 [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <ul className="flex w-max gap-6">
        {links.map(({ key, href, label: name, current, count }) => (
          <li key={key}>
            <Link
              href={href}
              onClick={onSelect}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative inline-flex h-11 items-center gap-2 rounded-md font-medium whitespace-nowrap text-muted-foreground hover:text-foreground focus-visible:ring-inset",
                "aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-1.5 aria-[current=page]:after:h-0.5 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-foreground",
                FOCUS,
              )}
            >
              {name}
              {count !== undefined && <span className="text-sm tabular-nums">{count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Filters on a list, as filled pills. They wrap, so every one stays in reach on a phone. */
export function PillLinks({ label, links, className }: { label: string; links: ViewLink[]; className?: string }) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="flex flex-wrap gap-2">
        {links.map(({ key, href, label: name, current, count }) => (
          <li key={key}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-full bg-muted px-4 font-medium whitespace-nowrap transition-colors",
                "aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground",
                FOCUS,
              )}
            >
              {name}
              {count !== undefined && <span className="text-sm tabular-nums">{count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
