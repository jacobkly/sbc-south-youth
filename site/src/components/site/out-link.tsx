import type { ComponentProps } from "react";

/** A link to someone else's site. It opens in a new tab, so ours stays open behind it. */
export function OutLink({ children, ...rest }: ComponentProps<"a">) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
