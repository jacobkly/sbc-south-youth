"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ChartColumnIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, CoffeeIcon, ExternalLinkIcon, HandCoinsIcon, HistoryIcon, HouseIcon,
  LayoutPanelTopIcon, LogOutIcon, MoonIcon, PlusIcon, ReceiptTextIcon, SearchIcon, SettingsIcon, SunIcon, UserPlusIcon,
  UserRoundIcon, UsersIcon, XIcon, type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { saveTheme, THEME_EVENT } from "@/lib/theme";
import {
  ACTIVITY, INCOME, MONTHS, PAYEES, groupBy, longDate, money, monthName, periodMonths, shortDate, totals,
  type Period, type Request,
} from "./data";
import { STATUS, useLab, useWaiting, type QueueFilter, type Screen, type StyleKey } from "./state";

export const PLACES: { screen: Screen; label: string; icon: LucideIcon }[] = [
  { screen: "home", label: "Home", icon: HouseIcon },
  { screen: "requests", label: "Requests", icon: ReceiptTextIcon },
  { screen: "income", label: "Income", icon: HandCoinsIcon },
  { screen: "payees", label: "Payees", icon: UsersIcon },
  { screen: "reports", label: "Reports", icon: ChartColumnIcon },
  { screen: "activity", label: "Activity", icon: HistoryIcon },
];
export const place = (screen: Screen) => PLACES.find((p) => p.screen === screen)!;
export const pathTo = (style: StyleKey, screen: Screen) => `/dev/lab/${style}${screen === "home" ? "" : `/${screen}`}`;

export const RING = "outline-none focus-visible:ring-3 focus-visible:ring-ring";
export const PRESS = "transition-[scale,background-color,opacity] duration-150 active:scale-[0.97]";

/** An amount with small raised cents, read out as one number. */
export function Money({ cents, className, small = "0.5em" }: { cents: number; className?: string; small?: string }) {
  const text = money(cents);
  const dot = text.lastIndexOf(".");
  return (
    <span className={cn("lab-figure whitespace-nowrap", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, dot)}
        <span style={{ fontSize: small, verticalAlign: "0.62em", letterSpacing: 0 }}>{text.slice(dot)}</span>
      </span>
    </span>
  );
}

export const Amount = ({ cents, className }: { cents: number; className?: string }) => (
  <span className={cn("lab-figure whitespace-nowrap", className)}>{money(cents)}</span>
);

export function Swatch({ kind, className }: { kind: "cafe" | "youth" | "spent"; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", className)} style={{ background: `var(--${kind})` }} />;
}

export function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold", className)}>
      {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

export function StatusMark({ status, className }: { status: Request["status"]; className?: string }) {
  const { label, color } = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium", className)} style={{ color }}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

/** Paid is the normal ending, so it's quiet: just the date. Anything else says its status. */
export function StatusOrDate({ request, className }: { request: Request; className?: string }) {
  if (request.status !== "paid") return <StatusMark status={request.status} className={className} />;
  return <span className={cn("whitespace-nowrap text-sm text-muted-foreground", className)}>Paid {shortDate(request.paid!)}</span>;
}

const themeListeners = (notify: () => void) => {
  window.addEventListener(THEME_EVENT, notify);
  return () => window.removeEventListener(THEME_EVENT, notify);
};
const isDark = () => document.documentElement.classList.contains("dark");
const useDark = () => useSyncExternalStore(themeListeners, isDark, () => false);

const STYLES: { key: StyleKey; name: string }[] = [
  { key: "a", name: "Balance" },
  { key: "b", name: "Blocks" },
  { key: "c", name: "Tape" },
];

/** The lab's own bar, above the design: which style, and light or dark. */
export function LabStrip({ style, screen }: { style: StyleKey; screen: Screen }) {
  const dark = useDark();
  return (
    <div className="flex items-center gap-1 bg-neutral-950 px-3 py-1.5 font-sans text-sm text-white">
      <span className="mr-auto hidden text-neutral-300 sm:block">Style lab, sample data</span>
      <nav aria-label="Styles" className="flex flex-1 gap-1 sm:flex-none">
        {STYLES.map(({ key, name }) => (
          <Link
            key={key}
            href={pathTo(key, screen)}
            aria-current={key === style ? "page" : undefined}
            className="rounded-md px-2.5 py-1.5 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-white aria-[current=page]:bg-white aria-[current=page]:text-neutral-950"
          >
            <span className="font-semibold uppercase">{key}</span> {name}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        onClick={() => saveTheme(dark ? "light" : "dark")}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-white"
        aria-label={dark ? "Switch to light" : "Switch to dark"}
      >
        {dark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
      </button>
    </div>
  );
}

export function Sheet({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  const { open } = useLab();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={heading}
      // A close event can land after React has already reopened the dialog.
      onClose={(event) => !event.currentTarget.open && open(null)}
      onClick={(event) => event.target === event.currentTarget && open(null)}
      className={cn(
        "lab-sheet fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[1.75rem] bg-popover text-foreground sm:top-0 sm:my-auto sm:h-fit sm:rounded-[1.5rem]",
        wide ? "sm:max-w-2xl" : "sm:max-w-md",
      )}
    >
      <div className="px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-7 sm:pt-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={heading} className="lab-title text-xl font-semibold">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => open(null)} className={cn("-mr-2 flex size-11 items-center justify-center rounded-full", RING)}>
            <XIcon className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const BUTTON = cn("flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-base font-semibold", RING, PRESS);
export function PrimaryButton({ className, ...props }: React.ComponentProps<"button">) {
  return <button type="button" className={cn(BUTTON, "bg-primary text-primary-foreground", className)} {...props} />;
}
export function PlainButton({ className, ...props }: React.ComponentProps<"button">) {
  return <button type="button" className={cn(BUTTON, "bg-muted text-foreground", className)} {...props} />;
}

/** What can be done with a request, by its status. */
export function RequestActions({ request, className }: { request: Request; className?: string }) {
  const { setStatus } = useLab();
  const { ref, status } = request;
  if (status === "approved") {
    return (
      <div className={cn("grid", className)}>
        <PrimaryButton onClick={() => setStatus(ref, "paid", `${ref} marked as paid.`)}>Mark as paid</PrimaryButton>
      </div>
    );
  }
  if (status !== "submitted" && status !== "needs_info") return null;
  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      {status === "submitted" ? (
        <PlainButton onClick={() => setStatus(ref, "needs_info", `Asked ${request.payee} about ${ref}.`)}>Ask</PlainButton>
      ) : (
        <PlainButton onClick={() => setStatus(ref, "rejected", `${ref} rejected.`)}>Reject</PlainButton>
      )}
      <PrimaryButton onClick={() => setStatus(ref, "approved", `${ref} approved.`)}>Approve</PrimaryButton>
    </div>
  );
}

export function RequestDetail({ request }: { request: Request }) {
  const facts: [string, ReactNode][] = [
    ["For", request.what],
    ["Store", request.vendor],
    ["Type", <span key="k" className="inline-flex items-center gap-2"><Swatch kind={request.kind} />{request.kind === "cafe" ? "Cafe" : "Youth"}</span>],
    ["Bought", longDate(request.date)],
    ...(request.paid ? [["Paid", longDate(request.paid)] as [string, ReactNode]] : []),
    ...(request.tag ? [["Tag", request.tag] as [string, ReactNode]] : []),
    ["Receipt", request.receipt ? "1 photo" : <span key="r" style={{ color: "var(--status-info)" }}>No receipt yet</span>],
  ];
  return (
    <>
      <Money cents={request.cents} className="block text-5xl font-semibold tracking-tight" small="0.45em" />
      <p className="mt-3 flex items-center gap-3"><StatusMark status={request.status} className="text-base" /><span className="text-muted-foreground">{request.ref}</span></p>
      <dl className="mt-7 grid gap-3.5">
        {facts.map(([name, value]) => (
          <div key={name} className="grid grid-cols-[5.5rem_1fr] gap-3"><dt className="text-muted-foreground">{name}</dt><dd className="font-medium">{value}</dd></div>
        ))}
      </dl>
      <RequestActions request={request} className="mt-8" />
    </>
  );
}

function RequestSheet({ id }: { id: string }) {
  const { requests } = useLab();
  const request = requests.find((r) => r.ref === id);
  return request ? <Sheet title={request.payee}><RequestDetail request={request} /></Sheet> : null;
}

const FIELD = cn("mt-1.5 block min-h-12 w-full rounded-[calc(var(--radius)*0.75)] border border-border bg-background px-3.5 text-base", RING);
const CREATE: { key: string; title: string; note: string; icon: LucideIcon; save: string }[] = [
  { key: "request", title: "Request", note: "Pay someone back", icon: ReceiptTextIcon, save: "Submit" },
  { key: "tithe", title: "Tithe or event", note: "Youth income", icon: HandCoinsIcon, save: "Add income" },
  { key: "cafe", title: "Cafe week", note: "Monday to Sunday", icon: CoffeeIcon, save: "Add week" },
  { key: "payee", title: "Payee", note: "Someone new to pay back", icon: UserPlusIcon, save: "Add payee" },
];

export function CreateSheet({ start }: { start?: string }) {
  const { open, say } = useLab();
  const [picked, setPicked] = useState(start);
  const choice = CREATE.find((c) => c.key === picked);
  if (!choice) {
    const income = picked === "income";
    const choices = income ? CREATE.filter((c) => c.key === "tithe" || c.key === "cafe") : CREATE;
    return (
      <Sheet title={income ? "Add income" : "Add"}>
        <ul className="-mx-2 grid gap-1">
          {choices.map(({ key, title, note, icon: Icon }) => (
            <li key={key}>
              <button type="button" onClick={() => setPicked(key)} className={cn("flex w-full items-center gap-4 rounded-2xl p-2 text-left hover:bg-muted", RING)}>
                <span className="flex size-12 items-center justify-center rounded-full bg-muted"><Icon className="size-5" /></span>
                <span><span className="block text-lg font-semibold">{title}</span><span className="text-muted-foreground">{note}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    );
  }
  return (
    <Sheet title={choice.key === "request" ? "New request" : choice.title}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          say("The lab doesn't save anything.");
          open(null);
        }}
        className="grid gap-5"
      >
        {choice.key === "payee" ? (
          <label className="font-medium">Name<input className={FIELD} /></label>
        ) : (
          <label className="block">
            <span className="font-medium">Amount</span>
            <span className="mt-1 flex items-baseline gap-1 border-b-2 border-border pb-1 focus-within:border-foreground">
              <span className="lab-figure text-4xl text-muted-foreground">$</span>
              <input inputMode="decimal" placeholder="0.00" className="lab-figure w-full bg-transparent text-5xl font-semibold tracking-tight outline-none placeholder:text-muted-foreground" />
            </span>
          </label>
        )}
        {choice.key === "request" && (
          <>
            <label className="font-medium">Who paid<select className={FIELD}>{PAYEES.map((p) => <option key={p.name}>{p.name}</option>)}</select></label>
            <fieldset>
              <legend className="font-medium">Type</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                {(["cafe", "youth"] as const).map((kind) => (
                  <label key={kind} className="flex min-h-12 items-center justify-center gap-2 rounded-[calc(var(--radius)*0.75)] border border-border font-medium has-checked:border-foreground has-checked:ring-1 has-checked:ring-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring">
                    <input type="radio" name="kind" className="sr-only" defaultChecked={kind === "youth"} /><Swatch kind={kind} />{kind === "cafe" ? "Cafe" : "Youth"}
                  </label>
                ))}
              </div>
            </fieldset>
            <PlainButton className="min-h-14 rounded-2xl" onClick={() => say("The lab doesn't take photos.")}><PlusIcon className="size-5" />Add receipt</PlainButton>
            <details className="group">
              <summary className={cn("flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg font-medium", RING)}>Store, date, tags, and notes<ChevronRightIcon className="size-5 transition-transform group-open:rotate-90" /></summary>
              <div className="grid gap-4 pt-2">
                <label className="font-medium">Store<input className={FIELD} /></label>
                <label className="font-medium">Bought<input type="date" defaultValue="2026-12-29" className={FIELD} /></label>
                <label className="font-medium">Tags<input className={FIELD} /></label>
                <label className="font-medium">What it was for<textarea rows={2} className={cn(FIELD, "py-3")} /></label>
              </div>
            </details>
          </>
        )}
        {(choice.key === "tithe" || choice.key === "cafe") && (
          <label className="font-medium">{choice.key === "cafe" ? "Week of" : "Date"}<input type="date" defaultValue={choice.key === "cafe" ? "2026-12-21" : "2026-12-29"} className={FIELD} /></label>
        )}
        <PrimaryButton type="submit" className="mt-1">{choice.save}</PrimaryButton>
      </form>
    </Sheet>
  );
}

/** Where every place goes, with a live number so it says something before it's opened. */
export function usePlaceNotes(): Record<Screen, string> {
  const waiting = useWaiting();
  const month = totals([MONTHS[11]]);
  return {
    home: `${money(month.left)} left over in December`,
    requests: waiting.count ? `${waiting.count} waiting, ${money(waiting.cents)}` : "Nothing waiting",
    income: `${money(month.income)} in December`,
    payees: `${PAYEES.length} people paid back`,
    reports: `${money(totals(MONTHS).left)} left over in 2026`,
    activity: `Last change ${shortDate(ACTIVITY[0].date)}, ${ACTIVITY[0].time}`,
  };
}

export function PlaceList({ style, screen }: { style: StyleKey; screen: Screen }) {
  const { open } = useLab();
  const notes = usePlaceNotes();
  return (
    <ul className="-mx-2 grid gap-0.5">
      {PLACES.map(({ screen: key, label, icon: Icon }) => (
        <li key={key}>
          <Link href={pathTo(style, key)} onClick={() => open(null)} aria-current={key === screen ? "page" : undefined} className={cn("flex min-h-15 items-center gap-4 rounded-2xl px-2 hover:bg-muted aria-[current=page]:bg-muted", RING)}>
            <Icon className="ml-1 size-6 shrink-0" />
            <span className="min-w-0 flex-1"><span className="block text-lg leading-tight font-semibold">{label}</span><span className="block truncate text-muted-foreground">{notes[key]}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FindSheet({ style, screen }: { style: StyleKey; screen: Screen }) {
  const { requests, open } = useLab();
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase();
  const found = words ? requests.filter((r) => [r.payee, r.vendor, r.what, r.ref].join(" ").toLowerCase().includes(words)).slice(0, 6) : [];
  return (
    <Sheet title="Search or go to" wide>
      <label className={cn("mb-5 flex min-h-13 items-center gap-3 rounded-full bg-muted px-4 focus-within:ring-3 focus-within:ring-ring")}>
        <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
        <input type="search" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" placeholder="Person, store, or number" className="w-full bg-transparent text-lg outline-none placeholder:text-muted-foreground" />
      </label>
      {!words && <PlaceList style={style} screen={screen} />}
      {words && !found.length && <p className="py-8 text-center text-muted-foreground">Nothing matches “{query.trim()}”.</p>}
      <ul className="-mx-2">
        {found.map((r) => (
          <li key={r.ref}>
            <button type="button" onClick={() => open({ request: r.ref })} className={cn("flex min-h-15 w-full items-center gap-3 rounded-2xl px-2 text-left hover:bg-muted", RING)}>
              <Initials name={r.payee} />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.payee}</span><span className="block truncate text-muted-foreground">{r.vendor}, {r.ref}</span></span>
              <Amount cents={r.cents} className="font-semibold" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

function AccountSheet() {
  const { say, open } = useLab();
  const dark = useDark();
  const away = (label: string) => () => { say(`${label} isn't part of the lab.`); open(null); };
  const rows: [string, LucideIcon][] = [["Account", UserRoundIcon], ["Settings", SettingsIcon], ["Portal", LayoutPanelTopIcon], ["Main site", ExternalLinkIcon], ["Sign out", LogOutIcon]];
  return (
    <Sheet title="Alex Example">
      <p className="-mt-4 mb-6 text-muted-foreground">Owner</p>
      <div role="group" aria-label="Theme" className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
        {(["light", "dark"] as const).map((theme) => (
          <button key={theme} type="button" aria-pressed={(theme === "dark") === dark} onClick={() => saveTheme(theme)} className={cn("flex min-h-11 items-center justify-center gap-2 rounded-full font-medium capitalize aria-pressed:bg-popover", RING)}>
            {theme === "dark" ? <MoonIcon className="size-4" /> : <SunIcon className="size-4" />}{theme}
          </button>
        ))}
      </div>
      <ul className="-mx-2">
        {rows.map(([label, Icon]) => (
          <li key={label}><button type="button" onClick={away(label)} className={cn("flex min-h-13 w-full items-center gap-4 rounded-2xl px-3 text-left text-lg font-medium hover:bg-muted", RING)}><Icon className="size-5 text-muted-foreground" />{label}</button></li>
        ))}
      </ul>
    </Sheet>
  );
}

export type ReportFilters = { by: "purchase" | "paid"; status: "settled" | "all" };
export const reportSentence = ({ by, status }: ReportFilters) =>
  `${status === "settled" ? "Approved and paid requests" : "Requests of every status"}, by ${by === "purchase" ? "purchase date" : "the date paid"}`;

export function ReportFilterSheet({ value, onChange }: { value: ReportFilters; onChange: (v: ReportFilters) => void }) {
  const option = (checked: boolean, label: string, pick: () => void) => (
    <button type="button" role="radio" aria-checked={checked} onClick={pick} className={cn("flex min-h-13 w-full items-center justify-between rounded-2xl px-3 text-left text-lg font-medium hover:bg-muted", RING)}>{label}{checked && <CheckIcon className="size-5" />}</button>
  );
  return (
    <Sheet title="What counts">
      <div role="radiogroup" aria-label="Count by" className="-mx-3"><p className="px-3 pb-1 text-muted-foreground">Count by</p>
        {option(value.by === "purchase", "Purchase date", () => onChange({ ...value, by: "purchase" }))}
        {option(value.by === "paid", "Date paid", () => onChange({ ...value, by: "paid" }))}
      </div>
      <div role="radiogroup" aria-label="Status" className="-mx-3 mt-5"><p className="px-3 pb-1 text-muted-foreground">Status</p>
        {option(value.status === "settled", "Approved and paid", () => onChange({ ...value, status: "settled" }))}
        {option(value.status === "all", "All statuses", () => onChange({ ...value, status: "all" }))}
      </div>
      <p className="mt-5 text-sm text-muted-foreground">The lab&apos;s sample totals stay the same.</p>
    </Sheet>
  );
}

export function Sheets({ style, screen }: { style: StyleKey; screen: Screen }) {
  const { sheet, message, say } = useLab();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => say(""), 3200);
    return () => clearTimeout(timer);
  }, [message, say]);
  return (
    <>
      {sheet === "create" && <CreateSheet />}
      {sheet === "find" && <FindSheet style={style} screen={screen} />}
      {sheet === "account" && <AccountSheet />}
      {typeof sheet === "object" && sheet && "create" in sheet && <CreateSheet start={sheet.create} />}
      {typeof sheet === "object" && sheet && "request" in sheet && <RequestSheet key={sheet.request} id={sheet.request} />}
      <div role="status" className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4">
        {message && <p className="rounded-full bg-foreground px-5 py-3 font-medium text-background shadow-lg">{message}</p>}
      </div>
    </>
  );
}

/** Which months the numbers cover. */
export function usePeriod(start: Period = "month") {
  const [period, setPeriod] = useState<Period>(start);
  const [end, setEnd] = useState(11);
  const range = periodMonths(period, end);
  const now = totals(MONTHS.slice(range.from, range.to + 1));
  const size = range.to - range.from + 1;
  const before = range.from - size >= 0 ? totals(MONTHS.slice(range.from - size, range.from)) : null;
  const beforeLabel = before ? periodMonths(period, range.from - 1).label : null;
  const step = (by: number) => setEnd((e) => Math.min(11, Math.max(0, e + by * (period === "quarter" ? 3 : 1))));
  return {
    period, end, ...range, now, before, beforeLabel, setPeriod,
    setEnd: (month: number) => { setEnd(month); if (period === "year") setPeriod("month"); },
    step, canBack: period !== "year" && range.from > 0, canNext: period !== "year" && range.to < 11,
  };
}
export type PeriodState = ReturnType<typeof usePeriod>;

export function PeriodSwitch({ state, className, item }: { state: PeriodState; className?: string; item?: string }) {
  return (
    <div role="group" aria-label="Period" className={cn("flex", className)}>
      {(["month", "quarter", "year"] as const).map((period) => (
        <button key={period} type="button" aria-pressed={state.period === period} onClick={() => state.setPeriod(period)} className={cn("min-h-11 rounded-full px-4 font-medium capitalize", RING, item)}>{period}</button>
      ))}
    </div>
  );
}

export function PeriodStep({ state, className }: { state: PeriodState; className?: string }) {
  const arrow = cn("flex size-11 items-center justify-center rounded-full hover:bg-muted disabled:opacity-30", RING);
  return (
    <div className={cn("flex items-center", className)}>
      <button type="button" aria-label="Earlier" disabled={!state.canBack} onClick={() => state.step(-1)} className={cn(arrow, "-ml-3")}><ChevronLeftIcon className="size-5" /></button>
      <span className="min-w-24 text-center text-lg font-semibold" aria-live="polite">{state.label}</span>
      <button type="button" aria-label="Later" disabled={!state.canNext} onClick={() => state.step(1)} className={arrow}><ChevronRightIcon className="size-5" /></button>
    </div>
  );
}

/** "$51.60 more than November", with the direction in words so it never relies on color. */
export function Compared({ now, before, label, className }: { now: number; before?: number; label: string | null; className?: string }) {
  if (before === undefined || !label) return <span className={cn("text-muted-foreground", className)}>Nothing earlier to compare</span>;
  const change = now - before;
  return <span className={cn("text-muted-foreground", className)}>{change === 0 ? `Same as ${label}` : <><span className="font-medium text-foreground">{money(Math.abs(change))} {change > 0 ? "more" : "less"}</span> than {label}</>}</span>;
}

/** An invisible slider over a chart: drag, tap, or arrow keys pick a month. */
function MonthSlider({ value, onChange }: { value: number; onChange: (month: number) => void }) {
  return (
    <input
      type="range" min={0} max={11} value={value} aria-label="Month" aria-valuetext={MONTHS[value].long}
      onChange={(event) => onChange(Number(event.target.value))}
      className="absolute inset-0 z-10 size-full cursor-pointer touch-pan-y opacity-0"
    />
  );
}

function MonthTicks({ from, to }: { from: number; to: number }) {
  return (
    <div aria-hidden className="mt-2 grid grid-cols-12 text-center text-xs text-muted-foreground">
      {MONTHS.map((m, i) => <span key={m.key} className={cn(i >= from && i <= to && "font-semibold text-foreground")}><span className="@md:hidden">{m.short[0]}</span><span className="hidden @md:inline">{m.short}</span></span>)}
    </div>
  );
}

const RUNNING = MONTHS.reduce<number[]>((all, m) => [...all, (all.at(-1) ?? 0) + totals([m]).left], [0]);

/** What's left over, adding up through the year. The chosen period is filled in. */
export function RunningChart({ state, className }: { state: PeriodState; className?: string }) {
  const clip = useId();
  const top = Math.max(...RUNNING) * 1.12;
  const x = (i: number) => (i / 12) * 1200;
  const y = (v: number) => 300 - (v / top) * 296;
  const line = RUNNING.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("");
  const left = x(state.from);
  const width = x(state.to + 1) - left;
  return (
    <div className={cn("@container", className)}>
      <div className="relative rounded-xl has-focus-visible:ring-3 has-focus-visible:ring-ring" style={{ height: "var(--chart, 12rem)" }}>
        <svg aria-hidden viewBox="0 0 1200 300" preserveAspectRatio="none" className="size-full overflow-visible">
          <defs><clipPath id={clip}><rect y={-10} height={320} width={1} className="transition-transform duration-300 ease-out" style={{ transform: `translateX(${left}px) scaleX(${width})` }} /></clipPath></defs>
          <path d={line} fill="none" stroke="var(--spent)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          <g clipPath={`url(#${clip})`}>
            <path d={`${line}L1200 300L0 300Z`} fill="var(--foreground)" opacity={0.1} />
            <path d={line} fill="none" stroke="var(--foreground)" strokeWidth={3} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </g>
          <line x1={0} x2={1200} y1={300} y2={300} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        </svg>
        <span aria-hidden className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground ring-3 ring-background transition-[left,top] duration-300 ease-out" style={{ left: `${((state.to + 1) / 12) * 100}%`, top: `${(y(RUNNING[state.to + 1]) / 300) * 100}%` }} />
        <MonthSlider value={state.end} onChange={state.setEnd} />
      </div>
      <MonthTicks from={state.from} to={state.to} />
    </div>
  );
}

/** Cafe and youth income stacked, with what was spent beside it. */
export function MonthBars({ state, height = 200, className }: { state: PeriodState; height?: number; className?: string }) {
  const top = Math.max(...MONTHS.map((m) => Math.max(m.cafe + m.youth, m.spent)));
  const part = (cents: number) => `${(cents / top) * 100}%`;
  return (
    <div className={cn("@container", className)}>
      <div className="relative rounded-xl has-focus-visible:ring-3 has-focus-visible:ring-ring">
        <div aria-hidden className="grid grid-cols-12 border-b border-border" style={{ height }}>
          {MONTHS.map((m, i) => (
            <div key={m.key} className={cn("flex h-full items-end justify-center gap-0.5 transition-opacity duration-200", (i < state.from || i > state.to) && "opacity-40")}>
              <div className="flex h-full w-[42%] max-w-7 flex-col justify-end gap-0.5">
                <span className="rounded-t-[4px]" style={{ height: part(m.youth), background: "var(--youth)" }} />
                <span style={{ height: part(m.cafe), background: "var(--cafe)" }} />
              </div>
              <span className="w-[26%] max-w-4 rounded-t-[4px]" style={{ height: part(m.spent), background: "var(--spent)" }} />
            </div>
          ))}
        </div>
        <MonthSlider value={state.end} onChange={state.setEnd} />
      </div>
      <MonthTicks from={state.from} to={state.to} />
      <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        {(["cafe", "youth", "spent"] as const).map((k) => <span key={k} className="inline-flex items-center gap-2"><Swatch kind={k} />{k === "cafe" ? "Cafe" : k === "youth" ? "Youth" : "Spent"}</span>)}
      </p>
    </div>
  );
}

export function ShowNumbers() {
  return (
    <details className="group">
      <summary className={cn("inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg font-medium", RING)}>Show the numbers<ChevronRightIcon className="size-4 transition-transform group-open:rotate-90" /></summary>
      <table className="mt-2 w-full text-right text-sm">
        <thead className="text-muted-foreground"><tr>{["Month", "Cafe", "Youth", "Spent", "Left"].map((h) => <th key={h} className="py-2 font-medium first:text-left">{h}</th>)}</tr></thead>
        <tbody className="lab-figure">
          {MONTHS.map((m) => (
            <tr key={m.key} className="border-t border-border"><th className="py-2 text-left font-medium">{m.short}</th>{[m.cafe, m.youth, m.spent, totals([m]).left].map((v, i) => <td key={i} className="py-2">{money(Math.round(v / 100) * 100).replace(".00", "")}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export const REPORT_TABS = ["Overview", "Income", "Requests", "Payees", "Timing"] as const;
export type ReportTab = (typeof REPORT_TABS)[number];
type Line = { label: string; note: string; cents?: number; text?: string; share: number; kind?: "cafe" | "youth" };

const DAY = 86_400_000;
/** The four smaller reports, from the sample rows for November and December. */
export function useBreakdown(tab: ReportTab): Line[] {
  const { requests } = useLab();
  const share = (lines: Omit<Line, "share">[]): Line[] => {
    const top = Math.max(1, ...lines.map((l) => l.cents ?? 0));
    return lines.map((l) => ({ ...l, share: (l.cents ?? 0) / top }));
  };
  const add = (rows: { cents: number }[]) => rows.reduce((t, r) => t + r.cents, 0);
  if (tab === "Income") return share(groupBy(INCOME, (i) => i.source).map(([label, rows]) => ({ label: `${label}s`, note: `${rows.length} added`, cents: add(rows), kind: rows[0].kind })).sort((a, b) => b.cents - a.cents));
  if (tab === "Requests") return share(groupBy(requests, (r) => r.vendor).map(([label, rows]) => ({ label, note: rows.length === 1 ? "1 request" : `${rows.length} requests`, cents: add(rows) })).sort((a, b) => b.cents - a.cents).slice(0, 7));
  if (tab === "Payees") return share(PAYEES.map((p) => ({ label: p.name, note: p.count === 1 ? "1 request" : `${p.count} requests`, cents: p.cents })));
  const waits = groupBy(requests.filter((r) => r.paid), (r) => monthName(r.date)).map(([label, rows]) => {
    const days = rows.reduce((t, r) => t + (Date.parse(r.paid!) - Date.parse(r.date)) / DAY, 0) / rows.length;
    return { label: `${label} purchases`, note: `${rows.length} paid`, text: `${days.toFixed(1)} days`, share: days / 7 };
  });
  return waits;
}

export function Breakdown({ tab, className }: { tab: ReportTab; className?: string }) {
  const lines = useBreakdown(tab);
  return (
    <div className={className}>
      <p className="mb-5 text-muted-foreground">{tab === "Timing" ? "From purchase to paid, on average" : "November and December 2026"}</p>
      <ul className="grid gap-5">
        {lines.map((l) => (
          <li key={l.label}>
            <div className="flex items-baseline justify-between gap-4"><span className="text-lg font-semibold">{l.label}</span>{l.text ? <span className="lab-figure text-lg font-semibold">{l.text}</span> : <Amount cents={l.cents!} className="text-lg font-semibold" />}</div>
            <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${l.share * 100}%`, background: l.kind ? `var(--${l.kind})` : "var(--foreground)" }} /></div>
            <p className="mt-1.5 text-sm text-muted-foreground">{l.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One line of filters that scrolls sideways instead of wrapping. */
export function FilterRow({ filters, value, onPick, className, item }: {
  filters: { key: QueueFilter; label: string; count: number }[]; value: QueueFilter; onPick: (key: QueueFilter) => void; className?: string; item?: string;
}) {
  return (
    <div role="group" aria-label="Status" className={cn("lab-noscrollbar flex gap-2 overflow-x-auto py-1", className)}>
      {filters.map(({ key, label, count }) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onPick(key)} className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-medium", RING, item)}>
          {label}<span className="lab-figure text-sm opacity-75">{count}</span>
        </button>
      ))}
    </div>
  );
}

export function SearchField({ value, onChange, label, className }: { value: string; onChange: (v: string) => void; label: string; className?: string }) {
  return (
    <label className={cn("flex min-h-12 items-center gap-3 rounded-full px-4 focus-within:ring-3 focus-within:ring-ring", className)}>
      <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={label} className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
    </label>
  );
}

export function AccountButton({ className }: { className?: string }) {
  const { open } = useLab();
  return <button type="button" aria-label="Your account and settings" onClick={() => open("account")} className={cn("flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground", RING, PRESS, className)}>AE</button>;
}

export function useScreen(): Screen {
  const last = usePathname().split("/")[4];
  return PLACES.find((p) => p.screen === last)?.screen ?? "home";
}

export function ReportTabs({ value, onPick, className, item }: { value: ReportTab; onPick: (tab: ReportTab) => void; className?: string; item?: string }) {
  return (
    <div role="group" aria-label="Report" className={cn("lab-noscrollbar flex overflow-x-auto", className)}>
      {REPORT_TABS.map((tab) => (
        <button key={tab} type="button" aria-pressed={tab === value} onClick={() => onPick(tab)} className={cn("min-h-11 shrink-0 font-medium", RING, item)}>{tab}</button>
      ))}
    </div>
  );
}

/** The filters as one sentence, with a way to change them. */
export function FilterSentence({ className }: { className?: string }) {
  const { sheet, open } = useLab();
  const [filters, setFilters] = useState<ReportFilters>({ by: "purchase", status: "settled" });
  return (
    <p className={cn("text-muted-foreground", className)}>
      {reportSentence(filters)}.{" "}
      <button type="button" onClick={() => open("report")} className={cn("-my-3 inline-flex min-h-11 items-center rounded font-medium text-foreground underline underline-offset-4", RING)}>Change</button>
      {sheet === "report" && <ReportFilterSheet value={filters} onChange={setFilters} />}
    </p>
  );
}

export function ActivityLine({ row }: { row: (typeof ACTIVITY)[number] }) {
  const { open } = useLab();
  const isRequest = row.ref.startsWith("R-");
  return (
    <>
      <span className="font-semibold">{row.who}</span> {row.what}{isRequest ? " " : ", "}
      {isRequest ? <button type="button" onClick={() => open({ request: row.ref })} className={cn("rounded font-medium underline underline-offset-4", RING)}>{row.ref}</button> : row.ref}
    </>
  );
}
