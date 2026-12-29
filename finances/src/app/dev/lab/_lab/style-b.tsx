"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DownloadIcon, PlusIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { ACTIVITY, INCOME, MONTHS, PAYEES, findings, groupBy, longDate, money, monthName, shortDate, totals, type Request } from "./data";
import {
  AccountButton, ActivityLine, Amount, Breakdown, FilterSentence, LabStrip, PLACES, PRESS, PeriodSwitch, RING, ReportTabs, SearchField,
  Sheets, ShowNumbers, StatusOrDate, pathTo, usePeriod, type PeriodState, type ReportTab,
} from "./shared";
import { STATUS, WAITING, useLab, useQueue, type Screen } from "./state";

const H2 = "lab-title text-[1.625rem] leading-tight font-bold";
const PILL = "bg-card aria-pressed:bg-primary aria-pressed:text-primary-foreground";
const ACTIONS: Record<Screen, { label: string; start: string | null }> = {
  home: { label: "New request", start: "request" },
  requests: { label: "New request", start: "request" },
  income: { label: "Add income", start: "income" },
  payees: { label: "Add payee", start: "payee" },
  reports: { label: "Export", start: null },
  activity: { label: "New request", start: "request" },
};

export function StyleB({ screen }: { screen: Screen }) {
  const { open, say } = useLab();
  const row = useRef<HTMLElement>(null);
  const { label, start } = ACTIONS[screen];
  const act = () => (start ? open({ create: start }) : say("The lab doesn’t export files."));
  const ActIcon = start ? PlusIcon : DownloadIcon;
  useEffect(() => {
    const nav = row.current;
    const here = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav && here) nav.scrollLeft = here.offsetLeft - 20;
  }, [screen]);
  return (
    <div className="lab lab-b min-h-dvh text-[1.0625rem]">
      <LabStrip style="b" screen={screen} />
      <header className="sticky top-0 z-20 bg-background">
        <div className="mx-auto flex max-w-[84rem] items-center gap-2 pr-4 lg:gap-3 lg:px-10 lg:py-3">
          <nav ref={row} aria-label="Main" className="lab-noscrollbar relative flex min-w-0 flex-1 gap-5 overflow-x-auto px-5 lg:gap-7 lg:px-1">
            {PLACES.map(({ screen: key, label: name }) => (
              <Link key={key} href={pathTo("b", key)} aria-current={key === screen ? "page" : undefined} className={cn("lab-title flex min-h-15 shrink-0 items-center text-[1.5rem] font-bold text-muted-foreground aria-[current=page]:text-foreground hover:text-foreground focus-visible:underline", "outline-none decoration-3 underline-offset-8")}>{name}</Link>
            ))}
          </nav>
          <button type="button" onClick={() => open("find")} aria-label="Search" className={cn("hidden size-12 items-center justify-center rounded-full bg-card lg:flex", RING)}><SearchIcon className="size-5" /></button>
          <button type="button" onClick={act} className={cn("hidden min-h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground lg:flex", RING, PRESS)}><ActIcon className="size-5" />{label}</button>
          <AccountButton className="bg-card text-foreground lg:size-12" />
        </div>
      </header>
      <main className="@container/main mx-auto max-w-[84rem] px-4 pt-2 pb-32 lg:px-10 lg:pt-6 lg:pb-20">
        <h1 className="sr-only">{PLACES.find((p) => p.screen === screen)!.label}</h1>
        {screen === "home" && <Home />}
        {screen === "requests" && <Requests />}
        {screen === "income" && <IncomeScreen />}
        {screen === "payees" && <Payees />}
        {screen === "reports" && <Reports />}
        {screen === "activity" && <Activity />}
      </main>
      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2.5 bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <button type="button" onClick={act} className={cn("flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-primary text-lg font-semibold text-primary-foreground", RING, PRESS)}><ActIcon className="size-5" />{label}</button>
        <button type="button" onClick={() => open("find")} aria-label="Search" className={cn("flex size-14 items-center justify-center rounded-full bg-card", RING, PRESS)}><SearchIcon className="size-6" /></button>
      </div>
      <Sheets style="b" screen={screen} />
    </div>
  );
}

function Block({ label, cents, share, href, className, style, big }: { label: string; cents: number; share: number; href: string; className?: string; style?: React.CSSProperties; big?: boolean }) {
  return (
    <Link href={href} aria-label={`${label}, ${money(cents)}`} className={cn("@container flex min-w-0 flex-col justify-between overflow-hidden rounded-[var(--radius)] transition-[flex-grow] duration-300 ease-out", RING, className)} style={{ flexGrow: share, flexBasis: 0, ...style }}>
      <span aria-hidden className="invisible p-3 font-semibold whitespace-nowrap @[4.75rem]:visible @3xl/main:p-5 @3xl/main:text-lg">{label}</span>
      <span aria-hidden className={cn("lab-figure invisible p-3 leading-none font-bold whitespace-nowrap @[4.75rem]:visible @3xl/main:p-5", big ? "text-base @[9rem]:text-[1.75rem] @[13rem]:text-[2.5rem] @md:text-[3.75rem]" : "text-base @[9rem]:text-[1.75rem] @[13rem]:text-[2.25rem]")}>{money(cents)}</span>
    </Link>
  );
}

/** Two rows of the same width: what came in, and where it went. */
function MoneyBlocks({ state }: { state: PeriodState }) {
  const { cafe, youth, spent, left } = state.now;
  const rowClass = "flex h-36 gap-1.5 @3xl/main:h-52";
  return (
    <div>
      <p className="mb-2 px-1 text-muted-foreground">In</p>
      <div className={rowClass}>
        <Block label="Cafe" cents={cafe} share={cafe} href={pathTo("b", "income")} style={{ background: "var(--cafe)", color: "var(--on-block)" }} />
        <Block label="Youth" cents={youth} share={youth} href={pathTo("b", "income")} style={{ background: "var(--youth)", color: "var(--on-block)" }} />
        {left < 0 && <span aria-hidden className="min-w-0 rounded-[var(--radius)] border-2 border-dashed border-muted-foreground" style={{ flexGrow: -left, flexBasis: 0 }} />}
      </div>
      <p className="mt-4 mb-2 px-1 text-muted-foreground">Out</p>
      <div className={rowClass}>
        <Block label="Spent" cents={spent} share={spent} href={pathTo("b", "requests")} style={{ background: "var(--spent)", color: "var(--background)" }} />
        {left > 0 && <Block big label="Left over" cents={left} share={left} href={pathTo("b", "reports")} className="bg-card" />}
      </div>
      {left < 0 && <p className="mt-4 px-1 text-xl font-semibold">{money(-left)} more went out than came in.</p>}
    </div>
  );
}

function MonthChips({ state }: { state: PeriodState }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => { if (row.current) row.current.scrollLeft = row.current.scrollWidth; }, []);
  return (
    <div ref={row} role="group" aria-label="Month" className="lab-noscrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 lg:mx-0 lg:px-1">
      {MONTHS.map((m, i) => <button key={m.key} type="button" aria-pressed={i >= state.from && i <= state.to} onClick={() => state.setEnd(i)} className={cn("min-h-11 min-w-15 shrink-0 rounded-full px-4 font-semibold", RING, PILL)}>{m.short}</button>)}
    </div>
  );
}

/** The year as thick stacked blocks: income above the line, spending below it. */
function YearBlocks({ state }: { state: PeriodState }) {
  const top = Math.max(...MONTHS.map((m) => totals([m]).income));
  const down = Math.max(...MONTHS.map((m) => m.spent));
  const px = (cents: number) => `${(cents / (top + down)) * 17}rem`;
  return (
    <div className="@container">
      <div className="grid grid-cols-12 gap-1 @xl:gap-2">
        {MONTHS.map((m, i) => (
          <button key={m.key} type="button" onClick={() => state.setEnd(i)} aria-pressed={i >= state.from && i <= state.to} aria-label={`${m.long}: ${money(m.cafe + m.youth)} in, ${money(m.spent)} out`} className={cn("group flex flex-col rounded-lg", RING)}>
            <span className={cn("flex w-full flex-col justify-end gap-0.5 transition-opacity", (i < state.from || i > state.to) && "opacity-45")} style={{ height: px(top) }}>
              <span className="rounded-[4px]" style={{ height: px(m.youth), background: "var(--youth)" }} /><span className="rounded-[4px]" style={{ height: px(m.cafe), background: "var(--cafe)" }} />
            </span>
            <span className="w-full py-1.5 text-center text-xs font-medium text-muted-foreground group-aria-pressed:font-bold group-aria-pressed:text-foreground"><span className="@xl:hidden">{m.short[0]}</span><span className="hidden @xl:inline">{m.short}</span></span>
            <span className={cn("block w-full", (i < state.from || i > state.to) && "opacity-45")} style={{ height: px(down) }}><span className="block rounded-[4px]" style={{ height: px(m.spent), background: "var(--spent)" }} /></span>
          </button>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-base text-muted-foreground">
        {(["cafe", "youth", "spent"] as const).map((k) => <span key={k} className="inline-flex items-center gap-2"><span aria-hidden className="size-3.5 rounded" style={{ background: `var(--${k})` }} />{k === "cafe" ? "Cafe" : k === "youth" ? "Youth" : "Spent"}</span>)}
      </p>
    </div>
  );
}

function Row({ request }: { request: Request }) {
  const { open } = useLab();
  return (
    <li>
      <button type="button" onClick={() => open({ request: request.ref })} className={cn("flex w-full items-center gap-4 rounded-[var(--radius)] bg-card p-3 pr-5 text-left", RING, PRESS)}>
        <span aria-hidden className="h-13 w-3 shrink-0 rounded-full" style={{ background: `var(--${request.kind})` }} />
        <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{request.payee}</span><span className="block truncate text-base text-muted-foreground">{request.vendor}{!request.receipt && ", no receipt"}</span></span>
        <span className="text-right"><Amount cents={request.cents} className="block text-xl font-bold" />{request.status === "paid" && <StatusOrDate request={request} />}</span>
      </button>
    </li>
  );
}

function Column({ status, rows, children }: { status: Request["status"]; rows: Request[]; children?: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between px-1"><h2 className={H2}>{STATUS[status].label}<span className="ml-2.5 text-muted-foreground">{rows.length}</span></h2><Amount cents={rows.reduce((t, r) => t + r.cents, 0)} className="text-lg font-semibold" /></div>
      <ul className="grid gap-1.5">{rows.map((r) => <Row key={r.ref} request={r} />)}</ul>
      {!rows.length && <p className="px-1 py-4 text-muted-foreground">Nothing here.</p>}
      {children}
    </section>
  );
}

function Home() {
  const state = usePeriod();
  const { requests } = useLab();
  const next = WAITING.map((status) => ({ status, rows: requests.filter((r) => r.status === status) })).filter((g) => g.rows.length);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <div className="flex flex-col gap-1 @3xl/main:flex-row @3xl/main:items-center @3xl/main:gap-6"><MonthChips state={state} /><PeriodSwitch state={state} item="px-3 text-muted-foreground aria-pressed:text-foreground aria-pressed:font-bold" /></div>
        <MoneyBlocks state={state} />
      </div>
      <section aria-labelledby="b-waiting">
        <h2 id="b-waiting" className={cn(H2, "mb-4 px-1")}>{next.length ? "Waiting on you" : "You’re all caught up"}</h2>
        <div className="grid gap-1.5 @2xl/main:grid-cols-3">
          {next.map(({ status, rows }) => (
            <Link key={status} href={pathTo("b", "requests")} className={cn("flex items-center gap-5 rounded-[var(--radius)] bg-card px-5 py-4 @2xl/main:flex-col @2xl/main:items-start", RING, PRESS)}>
              <span className="lab-figure w-8 text-[2.75rem] leading-none font-bold">{rows.length}</span><span className="flex-1 text-lg font-semibold">{STATUS[status].label}</span><Amount cents={rows.reduce((t, r) => t + r.cents, 0)} className="text-lg" />
            </Link>
          ))}
        </div>
      </section>
      <div className="grid gap-12 @4xl/main:grid-cols-[1.5fr_1fr] @4xl/main:gap-16">
        <section aria-labelledby="b-year"><h2 id="b-year" className={cn(H2, "mb-5 px-1")}>The year so far</h2><YearBlocks state={state} /></section>
        <section aria-labelledby="b-new"><h2 id="b-new" className={cn(H2, "mb-4 px-1")}>What changed in {MONTHS[state.end].long}</h2><ul className="grid gap-4 px-1 text-lg leading-snug">{findings(state.end).map((f) => <li key={f}>{f}</li>)}</ul></section>
      </div>
    </div>
  );
}

function Requests() {
  const { query, setQuery, rows, setFilter, filter } = useQueue();
  useEffect(() => { if (filter !== "all") setFilter("all"); }, [filter, setFilter]);
  const of = (status: Request["status"]) => rows.filter((r) => r.status === status);
  return (
    <div className="grid gap-10">
      <SearchField value={query} onChange={setQuery} label="Search requests" className="bg-card @3xl/main:max-w-md" />
      <div className="grid gap-10 @4xl/main:grid-cols-3 @4xl/main:gap-6">{WAITING.map((status) => <Column key={status} status={status} rows={of(status)} />)}</div>
      <div className="grid gap-10 @4xl/main:grid-cols-[2fr_1fr] @4xl/main:gap-6"><Column status="paid" rows={of("paid")} /><Column status="rejected" rows={of("rejected")} /></div>
    </div>
  );
}

function IncomeScreen() {
  const state = usePeriod();
  const { cafe, youth } = state.now;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4"><MonthChips state={state} />
        <div className="flex h-44 gap-1.5 @3xl/main:h-60">
          <Block big label="Cafe" cents={cafe} share={cafe} href={pathTo("b", "reports")} style={{ background: "var(--cafe)", color: "var(--on-block)" }} />
          <Block big label="Youth" cents={youth} share={youth} href={pathTo("b", "reports")} style={{ background: "var(--youth)", color: "var(--on-block)" }} />
        </div>
      </div>
      {groupBy(INCOME, (i) => monthName(i.date)).map(([month, rows]) => (
        <section key={month}>
          <h2 className={cn(H2, "mb-3 px-1")}>{month}</h2>
          <ul className="grid gap-1.5 @3xl/main:grid-cols-2">{rows.map((i) => <li key={i.id} className="flex items-center gap-4 rounded-[var(--radius)] bg-card p-3 pr-5"><span aria-hidden className="h-13 w-3 rounded-full" style={{ background: `var(--${i.kind})` }} /><span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{i.title}</span><span className="text-base text-muted-foreground">{i.source === "Cafe week" ? i.note : `${shortDate(i.date)}, ${i.note}`}</span></span><Amount cents={i.cents} className="text-xl font-bold" /></li>)}</ul>
        </section>
      ))}
    </div>
  );
}

function Payees() {
  const top = PAYEES[0].cents;
  return (
    <ul className="grid gap-1.5">
      {PAYEES.map((p) => (
        <li key={p.name} className="relative flex min-h-24 items-center justify-between gap-4 overflow-hidden rounded-[var(--radius)] bg-card px-5">
          <span aria-hidden className="absolute inset-y-0 left-0 bg-muted" style={{ width: `${(p.cents / top) * 100}%` }} />
          <span className="relative"><span className="block text-xl font-bold">{p.name}</span><span className="text-base">Paid back {p.count === 1 ? "once" : `${p.count} times`}</span></span>
          <Amount cents={p.cents} className="relative text-[1.625rem] font-bold" />
        </li>
      ))}
    </ul>
  );
}

function Reports() {
  const state = usePeriod("quarter");
  const [tab, setTab] = useState<ReportTab>("Overview");
  return (
    <div className="max-w-4xl">
      <ReportTabs value={tab} onPick={setTab} item={cn("rounded-full px-4", PILL)} className="-mx-4 gap-1.5 px-4 py-1 lg:mx-0 lg:px-1" />
      {tab === "Overview" ? (
        <div className="mt-5 grid gap-8">
          <PeriodSwitch state={state} item="px-3 text-muted-foreground aria-pressed:text-foreground aria-pressed:font-bold" className="-mb-5 -ml-2" />
          <MoneyBlocks state={state} /><YearBlocks state={state} /><FilterSentence className="px-1" /><div className="px-1"><ShowNumbers /></div>
        </div>
      ) : <Breakdown tab={tab} className="mt-6 rounded-[var(--radius)] bg-card p-5 @3xl/main:p-8" />}
    </div>
  );
}

function Activity() {
  return (
    <div className="max-w-3xl">
      {groupBy(ACTIVITY, (a) => a.date).map(([date, rows]) => (
        <section key={date} className="mb-9"><h2 className={cn(H2, "mb-3 px-1")}>{longDate(date)}</h2>
          <ul className="grid gap-1.5">{rows.map((a) => <li key={a.id} className="flex items-baseline justify-between gap-4 rounded-[var(--radius)] bg-card px-5 py-4 text-lg"><span><ActivityLine row={a} /></span><span className="text-base whitespace-nowrap text-muted-foreground">{a.time}</span></li>)}</ul>
        </section>
      ))}
    </div>
  );
}
