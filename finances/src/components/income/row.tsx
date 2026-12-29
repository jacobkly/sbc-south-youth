import type { ReactNode } from "react";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "cn";

const ROW = "-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl px-2 text-left";

/** A line in an income list. Owners tap it to edit. Viewers get the same line with nothing to tap. */
export function IncomeRow({
  onOpen,
  className,
  children,
}: {
  onOpen?: () => void;
  className?: string;
  children: ReactNode;
}) {
  if (!onOpen) return <div className={cn(ROW, className)}>{children}</div>;
  return (
    <button
      type="button"
      className={cn(
        ROW,
        "outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
        className,
      )}
      onClick={onOpen}
    >
      {children}
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}
