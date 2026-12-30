"use client";

import Link from "next/link";
import { ResponsiveSheetContent } from "@/components/portal/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetHeader, SheetTitle } from "@/components/portal/ui/sheet";
import type { AddItem } from "@/lib/portal/nav-items";

/** Everything someone can add, one tap from any screen. */
export function AddSheet({
  items,
  open,
  onOpenChange,
}: {
  items: AddItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <ResponsiveSheetContent>
        <SheetHeader>
          <SheetTitle>Add</SheetTitle>
          <SheetDescription className="sr-only">Pick what to add.</SheetDescription>
        </SheetHeader>
        <ul className="space-y-1 px-3">
          {items.map((item) => (
            <li key={item.href}>
              <SheetClose asChild>
                <Link
                  href={item.href}
                  className="flex w-full items-center gap-4 rounded-2xl p-2 text-left outline-none transition-[background-color,scale] hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] motion-reduce:active:scale-100"
                >
                  <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
                    <item.icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg leading-snug font-semibold">{item.label}</span>
                    <span className="block text-sm text-muted-foreground">{item.hint}</span>
                  </span>
                </Link>
              </SheetClose>
            </li>
          ))}
        </ul>
      </ResponsiveSheetContent>
    </Sheet>
  );
}
