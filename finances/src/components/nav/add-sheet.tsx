"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { CoffeeIcon, HandCoinsIcon, ReceiptTextIcon, UserPlusIcon, type LucideIcon } from "lucide-react";
import { CafeWeekSheet } from "@/components/income/cafe-week-sheet";
import { YouthIncomeSheet } from "@/components/income/youth-income-sheet";
import { NEW_REQUEST } from "@/components/nav/nav-items";
import { PayeeSheet } from "@/components/payees/payee-form";
import { ResponsiveSheetContent } from "@/components/ui/responsive-sheet";
import { Sheet, SheetClose, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { todayInLA, type IsoDate } from "@/lib/dates";
import type { CafeWeek } from "@/lib/income/cafe";
import { loadCafeWeeks } from "@/lib/income/queries";
import { defaultWeekEnding } from "@/lib/income/weeks";
import { createClient } from "@/lib/supabase/client";

const ROW =
  "flex w-full items-center gap-4 rounded-2xl p-2 text-left outline-none transition-[background-color,scale] hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring active:scale-[0.98] motion-reduce:active:scale-100 disabled:opacity-60";

function RowText({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <>
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-lg leading-snug font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{children}</span>
      </span>
    </>
  );
}

function RowButton(props: ComponentProps<"button">) {
  return <button type="button" className={ROW} {...props} />;
}

/** Everything an owner can add, one tap from any screen. Each opens the same sheet its own page uses. */
export function AddSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [adding, setAdding] = useState<"tithe" | "payee" | null>(null);
  const [cafe, setCafe] = useState<{ today: IsoDate; weeks: CafeWeek[] } | null>(null);
  const [cafeOpen, setCafeOpen] = useState(false);
  const [cafeState, setCafeState] = useState<"idle" | "loading" | "failed">("idle");

  function add(kind: "tithe" | "payee") {
    onOpenChange(false);
    setAdding(kind);
  }

  // The sheet needs the weeks already in, so picking one of those edits it instead of adding a second.
  async function addCafeWeek() {
    setCafeState("loading");
    try {
      const weeks = await loadCafeWeeks(createClient());
      setCafe({ today: todayInLA(), weeks });
      setCafeOpen(true);
      setCafeState("idle");
      onOpenChange(false);
    } catch {
      setCafeState("failed");
    }
  }

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (next) setCafeState("idle");
          onOpenChange(next);
        }}
      >
        <ResponsiveSheetContent>
          <SheetHeader>
            <SheetTitle>Add</SheetTitle>
            <SheetDescription className="sr-only">Pick what to add.</SheetDescription>
          </SheetHeader>
          <ul className="space-y-1 px-3">
            <li>
              <SheetClose asChild>
                <Link href={NEW_REQUEST.href} className={ROW}>
                  <RowText icon={ReceiptTextIcon} title="Request">
                    Someone to pay back, with receipts
                  </RowText>
                </Link>
              </SheetClose>
            </li>
            <li>
              <RowButton onClick={() => add("tithe")}>
                <RowText icon={HandCoinsIcon} title="Tithe or event">
                  Money youth brought in
                </RowText>
              </RowButton>
            </li>
            <li>
              <RowButton onClick={() => void addCafeWeek()} disabled={cafeState === "loading"}>
                <RowText icon={CoffeeIcon} title="Cafe week">
                  {cafeState === "loading" ? "Loading your weeks…" : "A week of sales from Square"}
                </RowText>
              </RowButton>
            </li>
            <li>
              <RowButton onClick={() => add("payee")}>
                <RowText icon={UserPlusIcon} title="Payee">
                  Someone new to pay back
                </RowText>
              </RowButton>
            </li>
          </ul>
          {cafeState === "failed" && (
            <p role="alert" className="px-5 text-sm text-destructive">
              Couldn&apos;t load the cafe weeks. Check your connection and try again.
            </p>
          )}
        </ResponsiveSheetContent>
      </Sheet>
      <PayeeSheet payee={adding === "payee" ? "new" : null} onClose={() => setAdding(null)} />
      <YouthIncomeSheet entry={adding === "tithe" ? "new" : null} onClose={() => setAdding(null)} />
      {cafe && (
        <CafeWeekSheet
          weekEnding={cafeOpen ? defaultWeekEnding(cafe.today) : null}
          weeks={cafe.weeks}
          today={cafe.today}
          onClose={() => setCafeOpen(false)}
        />
      )}
    </>
  );
}
