"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DownloadIcon, HouseIcon, PlusIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { LogoMark } from "@/components/nav/logo-mark";
import { ACTIVITY, INCOME, MONTHS, PAYEES, REQUESTS, findings, groupBy, longDate, shortDate, totals, type Kind, type Request } from "./data";
import {
  AccountButton, ActivityLine, Amount, Breakdown, FilterRow, FilterSentence, LabStrip, Money, MonthBars, PLACES, PRESS, PeriodStep, PeriodSwitch,
  PlainButton, RING, ReportTabs, RequestActions, RequestDetail, SearchField, Sheets, ShowNumbers, StatusMark, StatusOrDate, Swatch, pathTo, place,
  usePeriod, type ReportTab,
} from "./shared";
import { useLab, useQueue, useWaiting, type Screen } from "./state";

const PAPER = "rounded-[var(--radius)] bg-card";
const PILL = "rounded-lg bg-card aria-pressed:bg-primary aria-pressed:text-primary-foreground";

export function StyleC({ screen }: { screen: Screen }) {
  const { open } = useLab();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); open("find"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="lab lab-c min-h-dvh text-base">
      <LabStrip style="c" screen={screen} />
      <div className="mx-auto flex max-w-[84rem]">
        <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-28 shrink-0 flex-col items-center gap-1.5 py-6 lg:flex">
          <Link href={pathTo("c", "home")} aria-label="Finances home" className={cn("mb-5 rounded-lg", RING)}><LogoMark className="size-11" /></Link>
          {PLACES.map(({ screen: key, label, icon: Icon }) => <Link key={key} href={pathTo("c", key)} aria-current={key === screen ? "page" : undefined} className={cn("flex w-22 flex-col items-center gap-1 rounded-xl py-2.5 text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-primary", RING)}><Icon className="size-5.5" />{label}</Link>)}
        </nav>
        <div className="min-w-0 flex-1">
          <header className="flex items-center gap-3 px-4 pt-4 lg:px-8 lg:pt-6">
            <h1 className="mr-auto text-2xl font-semibold tracking-tight">{place(screen).label}</h1>
            <button type="button" onClick={() => open("find")} className={cn("hidden min-h-11 w-80 items-center gap-3 rounded-lg bg-card px-4 text-muted-foreground lg:flex", RING)}><SearchIcon className="size-4.5" />Search or go to…<kbd className="lab-figure ml-auto text-sm">Ctrl K</kbd></button>
            <button type="button" onClick={() => open("create")} className={cn("hidden min-h-11 items-center gap-2 rounded-lg bg-primary px-5 font-semibold text-primary-foreground lg:flex", RING, PRESS)}><PlusIcon className="size-5" />Add</button>
            <AccountButton className="bg-card text-foreground" />
          </header>
          <main className="@container/main px-4 pt-5 pb-32 lg:px-8 lg:pt-7 lg:pb-20">
            {screen === "home" && <Home />}
            {screen === "requests" && <Requests />}
            {screen === "income" && <IncomeScreen />}
            {screen === "payees" && <Payees />}
            {screen === "reports" && <Reports />}
            {screen === "activity" && <Activity />}
          </main>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-lg gap-1.5 rounded-2xl border border-border bg-popover p-1.5 shadow-lg shadow-black/15">
          <Link href={pathTo("c", "home")} aria-label="Home" aria-current={screen === "home" ? "page" : undefined} className={cn("flex size-13 items-center justify-center rounded-xl aria-[current=page]:text-primary", RING)}><HouseIcon className="size-6" /></Link>
          <button type="button" onClick={() => open("find")} className={cn("flex flex-1 items-center gap-3 rounded-xl bg-muted px-4 text-left text-[1.0625rem]", RING)}><SearchIcon className="size-5" />Search or go to…</button>
          <button type="button" aria-label="Add" onClick={() => open("create")} className={cn("flex size-13 items-center justify-center rounded-xl bg-primary text-primary-foreground", RING, PRESS)}><PlusIcon className="size-6" /></button>
        </div>
      </div>
      <Sheets style="c" screen={screen} />
    </div>
  );
}

/** A receipt line: a name, dots, and an amount. */
function Line({ label, children, strong }: { label: ReactNode; children: ReactNode; strong?: boolean }) {
  return (
    <div className={cn("flex items-baseline gap-2 py-1.5", strong && "text-lg font-semibold")}>
      <dt className="shrink-0">{label}</dt><span aria-hidden className="min-w-4 flex-1 translate-y-[-0.2em] border-b-2 border-dotted border-border" /><dd>{children}</dd>
    </div>
  );
}

function NextUp() {
  const { rows } = useWaiting();
  const [at, setAt] = useState(0);
  if (!rows.length) return <section className={cn(PAPER, "p-6")}><h2 className="text-xl font-semibold">Nothing’s waiting</h2><p className="mt-1 text-muted-foreground">New requests show up here.</p></section>;
  const index = at % rows.length;
  const request = rows[index];
  return (
    <section aria-label="Next request" className={cn(PAPER, "p-5 @2xl/main:p-7")}>
      <p className="flex justify-between"><StatusMark status={request.status} className="text-base" /><span className="lab-figure text-muted-foreground">{index + 1} of {rows.length}</span></p>
      <Money cents={request.cents} className="mt-4 block text-[2.75rem] leading-none font-medium tracking-tighter" small="0.5em" />
      <h2 className="mt-4 text-xl font-semibold">{request.payee}</h2>
      <p className="mt-0.5 text-muted-foreground">{request.what}, from {request.vendor}{!request.receipt && ". No receipt yet"}</p>
      <RequestActions request={request} className="mt-6 [&_button]:rounded-lg" />
      {rows.length > 1 && <PlainButton className="mt-3 w-full rounded-lg bg-transparent" onClick={() => setAt(index + 1)}>Skip for now</PlainButton>}
    </section>
  );
}

type Entry = { id: string; date: string; title: string; note: string; cents: number; kind: Kind; ref?: string; balance: number };

/** Every sample row that moved money, oldest first, with the year's balance after each. */
const START = totals(MONTHS.slice(0, 10)).left;
const ENTRIES: Entry[] = [
  ...INCOME.map((i) => ({ id: i.id, date: i.date, title: i.title, note: i.note, cents: i.cents, kind: i.kind })),
  ...REQUESTS.filter((r) => r.paid).map((r) => ({ id: r.ref, date: r.paid!, title: r.payee, note: r.vendor, cents: -r.cents, kind: r.kind, ref: r.ref })),
].sort((a, b) => a.date.localeCompare(b.date)).reduce<Entry[]>((all, e) => [...all, { ...e, balance: (all.at(-1)?.balance ?? START) + e.cents }], []);

function Tape({ month }: { month: number }) {
  const { open } = useLab();
  const [all, setAll] = useState(false);
  const m = MONTHS[month];
  const sum = totals([m]);
  const days = groupBy(ENTRIES.filter((e) => e.date.startsWith(m.key)).reverse(), (e) => e.date);
  return (
    <section aria-label={`${m.long} tape`} className="lab-tear rounded-t-[var(--radius)] bg-card px-5 pt-6 pb-10 @2xl/main:px-8">
      <dl><Line label={<span className="inline-flex items-center gap-2"><Swatch kind="cafe" />Cafe</span>}><Amount cents={sum.cafe} /></Line><Line label={<span className="inline-flex items-center gap-2"><Swatch kind="youth" />Youth</span>}><Amount cents={sum.youth} /></Line><Line label="Paid out"><Amount cents={-sum.spent} /></Line></dl>
      {!days.length && <p className="mt-6 border-t-2 border-dashed border-border pt-6 text-muted-foreground">The sample rows cover November and December.</p>}
      {days.slice(0, all ? undefined : 5).map(([date, rows]) => (
        <div key={date} className="mt-4 border-t-2 border-dashed border-border pt-4">
          <h3 className="flex justify-between gap-4 text-muted-foreground"><span>{longDate(date)}</span><span className="hidden @md/main:inline">Balance <Amount cents={rows[0].balance} /></span></h3>
          <ul className="mt-1">{rows.map((e) => {
            const body = <><Swatch kind={e.kind} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{e.title}</span><span className="block truncate text-muted-foreground">{e.note}</span></span><Amount cents={e.cents} className="font-medium" /></>;
            const row = "flex w-full items-center gap-3 py-2.5 text-left";
            return <li key={e.id}>{e.ref ? <button type="button" onClick={() => open({ request: e.ref! })} className={cn(row, "rounded-lg", RING)}>{body}</button> : <div className={row}>{body}</div>}</li>;
          })}</ul>
        </div>
      ))}
      {!all && days.length > 5 && <PlainButton className="mt-5 w-full rounded-lg" onClick={() => setAll(true)}>Show the rest of {m.long}</PlainButton>}
    </section>
  );
}

function Home() {
  const state = usePeriod();
  return (
    <div className="grid gap-8 @4xl/main:grid-cols-[minmax(0,1fr)_24rem] @4xl/main:items-start @4xl/main:gap-10">
      <div className="@4xl/main:order-2 @4xl/main:sticky @4xl/main:top-6"><NextUp />
        <section aria-labelledby="c-changed" className="mt-10 hidden @4xl/main:block"><h2 id="c-changed" className="text-xl font-semibold">What changed in {state.label}</h2><ul className="mt-3 grid gap-3">{findings(state.end).map((f) => <li key={f}>{f}</li>)}</ul></section>
      </div>
      <div>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div><p className="text-muted-foreground">Left over</p><Money cents={state.now.left} className="block text-[2.25rem] leading-tight font-medium tracking-tighter @4xl/main:text-[3.25rem]" small="0.5em" /></div>
          <PeriodStep state={state} className="-mr-2" />
        </div>
        <Tape key={state.end} month={state.end} />
        <section className="mt-10 @4xl/main:hidden"><h2 className="text-xl font-semibold">What changed in {state.label}</h2><ul className="mt-3 grid gap-3 text-[1.0625rem]">{findings(state.end).map((f) => <li key={f}>{f}</li>)}</ul></section>
      </div>
    </div>
  );
}

function Requests() {
  const queue = useQueue();
  const { open, requests } = useLab();
  const [picked, setPicked] = useState<string | null>(null);
  const shown: Request | undefined = requests.find((r) => r.ref === picked) ?? queue.rows[0];
  const pick = (ref: string) => { setPicked(ref); if (!window.matchMedia("(min-width: 80rem)").matches) open({ request: ref }); };
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_25rem] xl:items-start xl:gap-8">
      <div className="min-w-0">
        <SearchField value={queue.query} onChange={queue.setQuery} label="Search requests" className="rounded-lg bg-card" />
        <FilterRow filters={queue.filters} value={queue.filter} onPick={queue.setFilter} item={PILL} className="-mx-4 my-3 px-4 lg:mx-0 lg:px-1" />
        {!queue.rows.length && <p className="py-16 text-center text-muted-foreground">No requests match.</p>}
        <ul className={cn(PAPER, "divide-y divide-border overflow-hidden")}>
          {queue.rows.map((r) => (
            <li key={r.ref}><button type="button" onClick={() => pick(r.ref)} aria-current={shown?.ref === r.ref || undefined} className="flex w-full items-center gap-3 px-4 py-3.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset xl:aria-[current=true]:bg-muted">
              <Swatch kind={r.kind} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.payee}</span><span className="block truncate text-muted-foreground">{r.vendor}{!r.receipt && ", no receipt"}</span></span><span className="text-right"><Amount cents={r.cents} className="block font-medium" /><StatusOrDate request={r} /></span>
            </button></li>
          ))}
        </ul>
      </div>
      {shown && <aside aria-label="Request" className={cn(PAPER, "sticky top-6 hidden p-7 xl:block")}><h2 className="mb-5 text-xl font-semibold">{shown.payee}</h2><RequestDetail request={shown} /></aside>}
    </div>
  );
}

function IncomeScreen() {
  const state = usePeriod();
  const rows = INCOME.filter((i) => MONTHS.slice(state.from, state.to + 1).some((m) => i.date.startsWith(m.key)));
  return (
    <div className="grid gap-6 @4xl/main:grid-cols-[minmax(0,1fr)_24rem] @4xl/main:items-start @4xl/main:gap-10">
      <section className="lab-tear rounded-t-[var(--radius)] bg-card px-5 pt-5 pb-10 @2xl/main:px-8">
        <PeriodStep state={state} />
        {!rows.length && <p className="mt-4 border-t-2 border-dashed border-border pt-6 text-muted-foreground">The sample rows cover November and December.</p>}
        <ul className="mt-4 border-t-2 border-dashed border-border pt-2">{rows.map((i) => <li key={i.id} className="flex items-center gap-3 py-3"><Swatch kind={i.kind} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{i.title}</span><span className="text-muted-foreground">{i.source === "Cafe week" ? i.note : `${shortDate(i.date)}, ${i.note}`}</span></span><Amount cents={i.cents} className="font-medium" /></li>)}</ul>
        <dl className="mt-3 border-t-2 border-dashed border-border pt-4"><Line label="Cafe"><Amount cents={state.now.cafe} /></Line><Line label="Youth"><Amount cents={state.now.youth} /></Line><Line strong label="Total"><Amount cents={state.now.income} /></Line></dl>
      </section>
      <section aria-label="Income by month" className="@4xl/main:pt-5"><MonthBars state={state} /></section>
    </div>
  );
}

function Payees() {
  return <dl className="lab-tear max-w-3xl rounded-t-[var(--radius)] bg-card px-5 pt-5 pb-10 text-lg @2xl/main:px-8">{PAYEES.map((p) => <div key={p.name} className="border-b-2 border-dashed border-border py-4 last:border-0"><Line strong label={p.name}><Amount cents={p.cents} /></Line><p className="text-base text-muted-foreground">Paid back {p.count === 1 ? "once" : `${p.count} times`}</p></div>)}</dl>;
}

function Reports() {
  const state = usePeriod("quarter");
  const { say } = useLab();
  const [tab, setTab] = useState<ReportTab>("Overview");
  const { now } = state;
  return (
    <div className="max-w-4xl">
      <ReportTabs value={tab} onPick={setTab} item={cn("px-4", PILL)} className="-mx-4 gap-1.5 px-4 py-1 lg:mx-0 lg:px-1" />
      {tab === "Overview" ? (
        <div className="mt-4 grid gap-8">
          <div className="lab-tear rounded-t-[var(--radius)] bg-card px-5 pt-4 pb-10 @2xl/main:px-8">
            <div className="flex flex-wrap items-center justify-between gap-x-6"><PeriodStep state={state} /><PeriodSwitch state={state} item="rounded-lg px-3 text-muted-foreground aria-pressed:text-primary" className="-ml-3" /></div>
            <dl className="mt-4 border-t-2 border-dashed border-border pt-4 text-[1.0625rem]"><Line label="Cafe"><Amount cents={now.cafe} /></Line><Line label="Youth"><Amount cents={now.youth} /></Line><Line label="Spent"><Amount cents={-now.spent} /></Line></dl>
            <dl className="mt-3 border-t-2 border-dashed border-border pt-4"><Line strong label="Left over"><Amount cents={now.left} className="text-2xl" /></Line></dl>
            <FilterSentence className="mt-5" />
          </div>
          <MonthBars state={state} height={230} />
          <div className="flex flex-wrap items-start justify-between gap-4"><ShowNumbers /><button type="button" onClick={() => say("The lab doesn’t export files.")} className={cn("flex min-h-11 items-center gap-2 rounded-lg bg-card px-4 font-medium", RING)}><DownloadIcon className="size-4.5" />Export</button></div>
        </div>
      ) : <Breakdown tab={tab} className={cn(PAPER, "mt-4 p-5 @2xl/main:p-8")} />}
    </div>
  );
}

function Activity() {
  return (
    <div className="lab-tear max-w-3xl rounded-t-[var(--radius)] bg-card px-5 pt-6 pb-10 @2xl/main:px-8">
      {groupBy(ACTIVITY, (a) => a.date).map(([date, rows]) => <section key={date} className="border-b-2 border-dashed border-border py-5 first:pt-0 last:border-0"><h2 className="mb-1 text-muted-foreground">{longDate(date)}</h2><ul>{rows.map((a) => <li key={a.id} className="flex items-baseline justify-between gap-4 py-2 text-[1.0625rem]"><span><ActivityLine row={a} /></span><span className="lab-figure text-sm whitespace-nowrap text-muted-foreground">{a.time}</span></li>)}</ul></section>)}
    </div>
  );
}
