import { cn } from "cn";
import { TrendIcon } from "@/components/trend";
import { changeSentence, compareAmounts, formatChange } from "@/lib/reports/comparison";

/** How an amount changed from the period before, with an arrow and, for screen readers, in words. */
export function ChangeLine({
  current,
  before,
  label,
  large = false,
}: {
  current: number;
  before: number;
  label: string;
  /** Under a headline, where it also says what it compares with. */
  large?: boolean;
}) {
  const change = compareAmounts(current, before);
  const { amount, percent } = formatChange(change);
  return (
    <span
      className={cn(
        "flex flex-wrap items-center gap-x-1.5 text-muted-foreground",
        !large && "justify-end text-sm @lg:justify-start",
      )}
    >
      <span aria-hidden className="flex items-center gap-1 whitespace-nowrap">
        <TrendIcon direction={change.direction} />
        {amount}
      </span>
      {percent && (
        <span aria-hidden className="whitespace-nowrap">
          {percent}
        </span>
      )}
      {large && <span aria-hidden>from {label}</span>}
      <span className="sr-only">{changeSentence(current, before, label)}</span>
    </span>
  );
}
