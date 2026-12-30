import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRightIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "cn";

/*
 * The parts every list in the portal shares, so a row looks and presses the
 * same on every screen.
 */

/**
 * A row's shape. Its fill reaches a little past the text on both sides, so
 * the text lines up with the rest of the page.
 */
export const ROW = "-mx-2 flex min-h-16 items-center gap-3 rounded-2xl px-2 py-3 @4xl:-mx-3 @4xl:px-3 @4xl:py-3.5";

/** Added to a row that opens something. */
export const ROW_PRESS =
  "outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset";

/** A pressable row that's a button. Buttons don't stretch over negative margins on their own. */
export const ROW_BUTTON = cn(ROW, ROW_PRESS, "w-[calc(100%+1rem)] text-left @4xl:w-[calc(100%+1.5rem)]");

export const ROW_TITLE = "text-[1.0625rem] font-semibold";
export const ROW_DETAIL = "text-sm text-muted-foreground";

/** One line of a record's details: the label, then the value. Goes in a `dl` with `divide-y`. */
export const DETAIL = "grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 py-4";

export type Tone = "muted" | "review" | "info" | "pay" | "good" | "destructive";

const TONES: Record<Tone, string> = {
  muted: "text-muted-foreground",
  review: "text-review",
  info: "text-info",
  pay: "text-pay",
  good: "text-good",
  destructive: "text-destructive",
};

/** Where something stands: a dot and a word in its color. A hollow dot is something not out yet. */
export function StatusWord({
  tone,
  hollow = false,
  className,
  children,
}: {
  tone: Tone;
  hollow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap", TONES[tone], className)}
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", hollow ? "border-2 border-current" : "bg-current")}
        aria-hidden
      />
      {children}
    </span>
  );
}

/** A row that goes somewhere: a name, a line about it, and an arrow. */
export function LinkRow({
  href,
  title,
  detail,
  outside = false,
}: {
  href: string;
  title: ReactNode;
  detail?: ReactNode;
  /** Opens another app, so it's a full page load. */
  outside?: boolean;
}) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className={cn("block break-words", ROW_TITLE)}>{title}</span>
        {detail && <span className={cn("block", ROW_DETAIL)}>{detail}</span>}
      </span>
      {outside ? (
        <ArrowUpRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      ) : (
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      )}
    </>
  );
  const className = cn(ROW, ROW_PRESS);
  return outside ? (
    <a href={href} className={className}>
      {body}
    </a>
  ) : (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}
