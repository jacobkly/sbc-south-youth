import Link from "next/link";
import { cn } from "cn";

const PAGES = {
  requests: { href: "/admin/requests", label: "Requests" },
  payees: { href: "/admin/payees", label: "Payees" },
} as const;

const TITLE = "font-heading text-[2rem] leading-tight font-semibold tracking-tight";

/**
 * The page's title. On a phone, where the tab bar has only Requests, the other
 * page sits beside it, one tap away. With a sidebar both are already in view.
 */
export function RequestsPayeesHeading({ current }: { current: keyof typeof PAGES }) {
  const other = current === "requests" ? PAGES.payees : PAGES.requests;
  const link = (
    <Link
      href={other.href}
      className={cn(
        TITLE,
        "rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 wide:hidden rail:hidden",
      )}
    >
      {other.label}
    </Link>
  );

  return (
    <div className="flex items-baseline gap-5">
      {current === "payees" && link}
      <h1 className={TITLE}>{PAGES[current].label}</h1>
      {current === "requests" && link}
    </div>
  );
}
