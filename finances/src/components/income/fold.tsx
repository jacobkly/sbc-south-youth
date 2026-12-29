"use client";

import { useState, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "cn";

type FoldProps = {
  title: string;
  /** How much is in it, beside the title. */
  note: string;
  /** What it came to, on the right. */
  total: ReactNode;
  /** The money behind the total. */
  detail: string;
  defaultOpen?: boolean;
  children: ReactNode;
};

const SUMMARY =
  "-mx-2 block cursor-pointer list-none rounded-2xl px-2 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset [&::-webkit-details-marker]:hidden";

function Chevron({ open }: { open: boolean }) {
  return (
    <ChevronDownIcon
      className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
      aria-hidden
    />
  );
}

/**
 * A year as a plain line of text with its total, which opens to its months.
 * The money behind the total shows once it's open. Its contents render only
 * then, so years of tithes stay light on a phone.
 */
export function YearFold({ title, note, total, detail, defaultOpen = false, children }: FoldProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className={SUMMARY}>
        <span className="flex min-h-14 items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="font-heading text-xl font-semibold">{title}</span>{" "}
            <span className="ml-1 text-sm whitespace-nowrap text-muted-foreground tabular-nums">{note}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2 font-semibold tabular-nums">
            {total}
            <Chevron open={open} />
          </span>
        </span>
      </summary>
      {open && (
        <div className="pb-6">
          <p className="pb-2 text-sm text-muted-foreground tabular-nums">{detail}</p>
          <div className="divide-y border-t">{children}</div>
        </div>
      )}
    </details>
  );
}

/**
 * A month as a line under its year, which opens to what's in it. Its contents
 * render only once it's open.
 */
export function MonthFold({ title, note, total, detail, defaultOpen = false, children }: FoldProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="py-1">
      <summary className={SUMMARY}>
        <span className="block min-h-11 space-y-0.5 py-3">
          <span className="flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="text-[1.0625rem] font-semibold">{title}</span>{" "}
              <span className="ml-1 text-sm whitespace-nowrap text-muted-foreground tabular-nums">{note}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 font-semibold tabular-nums">
              {total}
              <Chevron open={open} />
            </span>
          </span>
          <span className="block text-sm text-muted-foreground tabular-nums">{detail}</span>
        </span>
      </summary>
      {open && <div className="pb-3 pl-4">{children}</div>}
    </details>
  );
}
