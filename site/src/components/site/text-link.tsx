import Link from "next/link";
import type { ReactNode } from "react";

export const textLinkClasses =
  "inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-[0.35em] hover:decoration-4";

/** An underlined link on its own line, for the quieter thing to do. */
export function TextLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  const props = { href, className: `${textLinkClasses} ${className}` };
  return /^(https?:|mailto:|tel:)|\.ics$/.test(href) ? <a {...props}>{children}</a> : <Link {...props}>{children}</Link>;
}
