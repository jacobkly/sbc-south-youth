"use client";

import { cn } from "cn";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** Picks one of a few views of the same thing, as underlined words. */
export function TextToggle<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  /** Names the group for screen readers, like "Period". */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      spacing={6}
      value={value}
      onValueChange={(next) => next && onChange(next as T)}
      aria-label={label}
      className={className}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(
            "min-w-0 rounded-md px-0 text-muted-foreground decoration-2 underline-offset-8 hover:bg-transparent",
            "data-[state=on]:bg-transparent data-[state=on]:text-foreground data-[state=on]:underline",
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
