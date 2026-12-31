import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "dark";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent",
  secondary: "ring-1 ring-line-strong ring-inset hover:bg-surface",
  // For use on the blue footer, or on a photo.
  dark: "bg-bg text-fg",
};

export function buttonClasses({
  variant = "primary",
  className = "",
}: { variant?: ButtonVariant; className?: string } = {}): string {
  return [
    "inline-flex min-h-13 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-box px-6.5 text-center font-semibold select-none",
    "transition-[translate,background-color] duration-200 hover:-translate-y-0.5 active:translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.15em] [&_svg]:shrink-0",
    variants[variant],
    className,
  ].join(" ");
}

type Common = { variant?: ButtonVariant; className?: string; children: ReactNode };

/** The one solid thing to press. Pass `href` to `ButtonLink` for a link that looks like a button. */
export function Button({ variant, className, children, type = "button", ...rest }: Common & ComponentProps<"button">) {
  return (
    <button type={type} className={buttonClasses({ variant, className })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ variant, className, children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClasses({ variant, className })} {...rest}>
      {children}
    </Link>
  );
}
