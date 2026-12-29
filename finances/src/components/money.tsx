import { cn } from "cn";
import { formatCents } from "@/lib/money";

/** A headline amount with small raised cents, read out as one number. */
export function Money({ cents, className }: { cents: number; className?: string }) {
  const text = formatCents(cents);
  const dot = text.lastIndexOf(".");
  return (
    <span className={cn("block font-semibold tracking-tight whitespace-nowrap tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, dot)}
        <span className="align-[0.62em] text-[0.42em] leading-[0] tracking-normal">{text.slice(dot)}</span>
      </span>
    </span>
  );
}

/**
 * The one number a screen is about, under a quiet label. Long amounts shrink
 * on a phone so they never run off the side.
 */
export function Headline({ label, cents, children }: { label: React.ReactNode; cents: number; children?: React.ReactNode }) {
  const long = formatCents(cents).length > 10;
  return (
    <div>
      <p className="text-lg text-muted-foreground">{label}</p>
      <Money
        cents={cents}
        className={cn("mt-1 leading-none @4xl/main:text-[5.25rem]", long ? "text-[3.25rem]" : "text-[3.75rem]")}
      />
      {children && <div className="mt-3 text-muted-foreground">{children}</div>}
    </div>
  );
}
