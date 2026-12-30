import type { ReactNode } from "react";
import { cn } from "cn";

/** In place of a list with nothing in it: what will be here, and how to add the first one. */
export function EmptyState({
  id,
  title,
  text,
  className,
  children,
}: {
  id: string;
  title: string;
  text?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("space-y-4 py-10", className)}>
      <div className="space-y-1.5">
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {text && <p className="max-w-prose text-muted-foreground">{text}</p>}
      </div>
      {children}
    </section>
  );
}
