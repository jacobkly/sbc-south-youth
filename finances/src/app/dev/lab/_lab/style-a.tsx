"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRightIcon, DownloadIcon, HistoryIcon, PlusIcon, SearchIcon } from "lucide-react";
import { cn } from "cn";
import { LogoMark } from "@/components/nav/logo-mark";
import { ACTIVITY, INCOME, MONTHS, PAYEES, findings, groupBy, longDate, money, monthName, shortDate, type Request } from "./data";
import {
  AccountButton, ActivityLine, Amount, Breakdown, Compared, FilterRow, FilterSentence, Initials, LabStrip, Money, MonthBars, PLACES,
  PRESS, PeriodStep, PeriodSwitch, RING, ReportTabs, RunningChart, SearchField, Sheets, ShowNumbers, StatusOrDate, Swatch, pathTo, place,
  usePeriod, type ReportTab,
} from "./shared";
import { STATUS, useLab, useQueue, useWaiting, type Screen } from "./state";

const TABS: Screen[] = ["home", "requests", "income", "reports"];
const TEXT_TAB = "mr-6 rounded-md px-0 text-base text-muted-foreground decoration-2 underline-offset-8 aria-pressed:text-foreground aria-pressed:underline";
const H2 = "lab-title text-2xl font-semibold tracking-tight";

export function StyleA({ screen }: { screen: Screen }) {
  const { open } = useLab();
  const tab = screen === "payees" ? "requests" : screen;
  return (
    <div className="lab lab-a min-h-dvh text-base">
      <LabStrip style="a" screen={screen} />
      <div className="mx-auto flex max-w-[90rem]">
        <aside className="sticky top-0 hidden h-[calc(100dvh-2.75rem)] w-64 shrink-0 flex-col px-5 py-7 lg:flex">
          <Link href={pathTo("a", "home")} className={cn("mb-7 flex items-center gap-3 rounded-lg px-2 text-lg font-semibold", RING)}><LogoMark className="size-9" />Finances</Link>
          <button type="button" onClick={() => open("find")} className={cn("mb-5 flex min-h-11 items-center gap-3 rounded-full bg-muted px-4 text-muted-foreground", RING)}><SearchIcon className="size-4.5" />Search</button>
          <nav aria-label="Main" className="grid gap-1">
            {PLACES.map(({ screen: key, label, icon: Icon }) => (
              <Link key={key} href={pathTo("a", key)} aria-current={key === screen ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-[1.0625rem] font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground", RING)}><Icon className="size-5" />{label}</Link>
            ))}
          </nav>
          <button type="button" onClick={() => open("create")} className={cn("mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground", RING, PRESS)}><PlusIcon className="size-5" />Add</button>
          <button type="button" onClick={() => open("account")} className={cn("mt-auto flex items-center gap-3 rounded-xl p-2 text-left hover:bg-muted", RING)}><Initials name="Alex Example" /><span><span className="block font-semibold">Alex Example</span><span className="text-sm text-muted-foreground">Account and settings</span></span></button>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex items-center gap-1 px-5 pt-3 lg:hidden">
            <Link href={pathTo("a", "home")} aria-label="Finances home" className={cn("mr-auto rounded-lg", RING)}><LogoMark className="size-9" /></Link>
            <button type="button" aria-label="Search" onClick={() => open("find")} className={cn("flex size-11 items-center justify-center rounded-full", RING)}><SearchIcon className="size-6" /></button>
            <Link href={pathTo("a", "activity")} aria-label="Activity" aria-current={screen === "activity" ? "page" : undefined} className={cn("mr-2 flex size-11 items-center justify-center rounded-full aria-[current=page]:bg-muted", RING)}><HistoryIcon className="size-6" /></Link>
            <AccountButton className="size-10" />
          </header>
          <main className="@container/main px-5 pt-5 pb-36 lg:px-10 lg:pt-10 lg:pb-20">
            {screen === "home" && <Home />}
            {screen === "requests" && <Requests />}
            {screen === "payees" && <Payees />}
            {screen === "income" && <IncomeScreen />}
            {screen === "reports" && <Reports />}
            {screen === "activity" && <Activity />}
          </main>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center gap-2.5 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <nav aria-label="Main" className="grid max-w-md flex-1 grid-cols-4 rounded-full border border-border bg-popover p-1.5 shadow-lg shadow-black/10">
          {TABS.map((key) => {
            const { label, icon: Icon } = place(key);
            return <Link key={key} href={pathTo("a", key)} aria-current={key === tab ? "page" : undefined} className={cn("flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-[0.8125rem] font-medium text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground", RING)}><Icon className="size-5.5" />{label}</Link>;
          })}
        </nav>
        <button type="button" aria-label="Add" onClick={() => open("create")} className={cn("flex size-[4.125rem] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-black/10", RING, PRESS)}><PlusIcon className="size-7" /></button>
      </div>
      <Sheets style="a" screen={screen} />
    </div>
  );
}

function RequestRows({ rows }: { rows: Request[] }) {
  const { open } = useLab();
  return (
    <ul className="-mx-2">
      {rows.map((r) => (
        <li key={r.ref}>
          <button type="button" onClick={() => open({ request: r.ref })} className={cn("flex w-full items-center gap-3.5 rounded-2xl px-2 py-3 text-left hover:bg-muted", RING)}>
            <Initials name={r.payee} className="size-11" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[1.0625rem] font-semibold">{r.payee}</span>
              <span className="block truncate text-muted-foreground">{r.vendor}{!r.receipt && ", no receipt"}</span>
            </span>
            <span className="text-right"><Amount cents={r.cents} className="block text-[1.0625rem] font-semibold" /><StatusOrDate request={r} /></span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Home() {
  const state = usePeriod();
  const { requests, setFilter } = useLab();
  const waiting = useWaiting();
  const { now, before } = state;
  // Phones read one column in `order`. Wide screens split it in two.
  const column = "contents @4xl/main:grid @4xl/main:content-start @4xl/main:gap-14";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:gap-x-16">
      <div className={column}>
        <section aria-label="Balance" className="order-1">
          <h1 className="text-lg text-muted-foreground">Left over in {state.label}</h1>
          <Money cents={now.left} className="mt-1 block text-[3.75rem] leading-none font-semibold tracking-tight @4xl/main:text-[5.25rem]" small="0.42em" />
          <p className="mt-3"><Compared now={now.left} before={before?.left} label={state.beforeLabel} /></p>
          <RunningChart state={state} className="mt-5 [--chart:8.5rem] @4xl/main:mt-7 @4xl/main:[--chart:12rem]" />
          <PeriodSwitch state={state} item={TEXT_TAB} className="mt-2" />
        </section>
        <section aria-label="In and out" className="order-3">
          <dl className="grid grid-cols-2 gap-6">
            <div><dt className="text-muted-foreground">Money in</dt><dd className="mt-1 text-2xl font-semibold"><Amount cents={now.income} /></dd></div>
            <div><dt className="text-muted-foreground">Money out</dt><dd className="mt-1 text-2xl font-semibold"><Amount cents={now.spent} /></dd></div>
          </dl>
          <div aria-hidden className="mt-7 flex h-3 gap-0.5 overflow-hidden rounded-full">
            <span style={{ flexGrow: now.cafe, background: "var(--cafe)" }} /><span style={{ flexGrow: now.youth, background: "var(--youth)" }} />
          </div>
          <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
            <span className="inline-flex items-center gap-2"><Swatch kind="cafe" />Cafe <Amount cents={now.cafe} className="font-semibold" /></span>
            <span className="inline-flex items-center gap-2"><Swatch kind="youth" />Youth <Amount cents={now.youth} className="font-semibold" /></span>
          </p>
        </section>
        <section aria-labelledby="a-changed" className="order-4">
          <h2 id="a-changed" className={H2}>What changed in {MONTHS[state.end].long}</h2>
          <ul className="mt-4 grid max-w-prose gap-4 text-lg leading-snug">{findings(state.end).map((text) => <li key={text}>{text}</li>)}</ul>
        </section>
      </div>
      <div className={column}>
        <section aria-labelledby="a-waiting" className="order-2">
          <h2 id="a-waiting" className={H2}>{waiting.count ? `${waiting.count} waiting, ${money(waiting.cents)}` : "Nothing’s waiting"}</h2>
          <ul className="-mx-2 mt-2">
            {waiting.groups.filter((g) => g.count).map((g) => (
              <li key={g.status}>
                <Link href={pathTo("a", "requests")} onClick={() => setFilter(g.status)} className={cn("flex min-h-13 items-center gap-3 rounded-2xl px-2 text-[1.0625rem] hover:bg-muted", RING)}>
                  <span className="lab-figure w-4 font-semibold" style={{ color: STATUS[g.status].color }}>{g.count}</span><span className="flex-1 font-medium">{STATUS[g.status].label}</span><Amount cents={g.cents} /><ChevronRightIcon className="size-5 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="a-latest" className="order-5"><h2 id="a-latest" className={H2}>Latest</h2><div className="mt-2"><RequestRows rows={requests.filter((r) => r.status === "paid").slice(0, 4)} /></div></section>
        <section aria-labelledby="a-people" className="order-6">
          <h2 id="a-people" className={H2}>Paid back most</h2>
          <ul className="mt-4 grid gap-4 text-[1.0625rem]">{PAYEES.slice(0, 3).map((p) => <li key={p.name} className="flex justify-between"><span className="font-medium">{p.name}</span><Amount cents={p.cents} /></li>)}</ul>
        </section>
      </div>
    </div>
  );
}

function PairHeading({ current }: { current: "requests" | "payees" }) {
  return (
    <div className="mb-6 flex gap-6">
      {(["requests", "payees"] as const).map((key) => key === current
        ? <h1 key={key} className="lab-title text-[2rem] leading-tight font-semibold tracking-tight">{place(key).label}</h1>
        : <Link key={key} href={pathTo("a", key)} className={cn("lab-title rounded-lg text-[2rem] leading-tight font-semibold tracking-tight text-muted-foreground hover:text-foreground lg:hidden", RING)}>{place(key).label}</Link>)}
    </div>
  );
}

const PILL = "bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground";

function Requests() {
  const queue = useQueue();
  const { open } = useLab();
  return (
    <>
      <PairHeading current="requests" />
      <div className="grid gap-4 @4xl/main:grid-cols-[1fr_18rem] @4xl/main:items-center">
        <FilterRow filters={queue.filters} value={queue.filter} onPick={queue.setFilter} item={PILL} className="-mx-5 px-5 lg:mx-0 lg:px-1" />
        <SearchField value={queue.query} onChange={queue.setQuery} label="Search requests" className="bg-muted" />
      </div>
      {!queue.rows.length && <p className="py-20 text-center text-lg text-muted-foreground">No requests match.</p>}
      <div className="mt-6 @4xl/main:hidden">
        {groupBy(queue.rows, (r) => monthName(r.date)).map(([month, rows]) => <section key={month} className="mb-8"><h2 className="mb-1 text-muted-foreground">{month}</h2><RequestRows rows={rows} /></section>)}
      </div>
      {queue.rows.length > 0 && (
        <table className="mt-8 hidden w-full text-left @4xl/main:table">
          <thead className="text-muted-foreground"><tr>{["Person", "Store", "For", "Bought", "Status", "Amount"].map((h) => <th key={h} className="border-b border-border pb-3 font-medium last:text-right">{h}</th>)}</tr></thead>
          <tbody>
            {queue.rows.map((r) => (
              <tr key={r.ref} onClick={() => open({ request: r.ref })} className="cursor-pointer border-b border-border hover:bg-muted">
                <td className="py-4 pr-4 font-semibold"><button type="button" className={cn("rounded text-left", RING)}>{r.payee}</button></td>
                <td className="pr-4">{r.vendor}</td>
                <td className="max-w-64 truncate pr-4 text-muted-foreground">{r.what}{!r.receipt && ", no receipt"}</td>
                <td className="pr-4 whitespace-nowrap">{shortDate(r.date)}</td>
                <td className="pr-4"><StatusOrDate request={r} className="text-base" /></td>
                <td className="text-right font-semibold"><Amount cents={r.cents} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function Payees() {
  return (
    <>
      <PairHeading current="payees" />
      <ul className="grid gap-x-16 @3xl/main:grid-cols-2">
        {PAYEES.map((p) => (
          <li key={p.name} className="flex items-center gap-4 border-b border-border py-5">
            <Initials name={p.name} className="size-12" />
            <span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold">{p.name}</span><span className="text-muted-foreground">Paid back {p.count === 1 ? "once" : `${p.count} times`}</span></span>
            <Amount cents={p.cents} className="text-lg font-semibold" />
          </li>
        ))}
      </ul>
    </>
  );
}

function IncomeScreen() {
  const state = usePeriod();
  return (
    <div className="grid gap-12 @4xl/main:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] @4xl/main:gap-16">
      <section>
        <h1 className="text-lg text-muted-foreground">Income in {state.label}</h1>
        <Money cents={state.now.income} className="mt-1 block text-[3.75rem] leading-none font-semibold tracking-tight" small="0.42em" />
        <p className="mt-3"><Compared now={state.now.income} before={state.before?.income} label={state.beforeLabel} /></p>
        <MonthBars state={state} className="mt-7" />
        <PeriodSwitch state={state} item={TEXT_TAB} className="mt-3" />
      </section>
      <section aria-label="Added income">
        {groupBy(INCOME, (i) => monthName(i.date)).map(([month, rows]) => (
          <div key={month} className="mb-9">
            <h2 className={H2}>{month}</h2>
            <ul className="mt-2">{rows.map((i) => <li key={i.id} className="flex items-center gap-3.5 py-3"><Swatch kind={i.kind} className="size-3" /><span className="min-w-0 flex-1"><span className="block text-[1.0625rem] font-semibold">{i.title}</span><span className="text-muted-foreground">{i.source === "Cafe week" ? i.note : `${shortDate(i.date)}, ${i.note}`}</span></span><Amount cents={i.cents} className="text-[1.0625rem] font-semibold" /></li>)}</ul>
          </div>
        ))}
      </section>
    </div>
  );
}

function Reports() {
  const state = usePeriod("quarter");
  const { say } = useLab();
  const [tab, setTab] = useState<ReportTab>("Overview");
  const { now } = state;
  return (
    <div className="mx-auto max-w-4xl lg:mx-0">
      <h1 className="sr-only">Reports</h1>
      <div className="flex items-center gap-3">
        <ReportTabs value={tab} onPick={setTab} item={TEXT_TAB} className="-ml-5 flex-1 pl-5 lg:ml-0 lg:pl-1" />
        <button type="button" aria-label="Export" onClick={() => say("The lab doesn’t export files.")} className={cn("flex size-11 shrink-0 items-center justify-center rounded-full bg-muted", RING)}><DownloadIcon className="size-5" /></button>
      </div>
      {tab === "Overview" ? (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6"><PeriodStep state={state} /><PeriodSwitch state={state} item={cn(TEXT_TAB, "last:mr-0")} /></div>
          <p className="mt-3 text-muted-foreground">Left over</p>
          <Money cents={now.left} className="block text-[3.25rem] leading-tight font-semibold tracking-tight" small="0.42em" />
          <MonthBars state={state} className="mt-6" height={230} />
          <dl className="mt-10 text-lg">
            {([["Cafe income", now.cafe], ["Youth income", now.youth], ["Spent", -now.spent]] as const).map(([label, cents]) => <div key={label} className="flex justify-between border-b border-border py-4"><dt>{label}</dt><dd className="font-semibold"><Amount cents={cents} /></dd></div>)}
          </dl>
          <FilterSentence className="mt-6" />
          <div className="mt-6"><ShowNumbers /></div>
        </>
      ) : <Breakdown tab={tab} className="mt-8" />}
    </div>
  );
}

function Activity() {
  return (
    <div className="max-w-2xl">
      <h1 className="lab-title mb-8 text-[2rem] leading-tight font-semibold tracking-tight">Activity</h1>
      {groupBy(ACTIVITY, (a) => a.date).map(([date, rows]) => (
        <section key={date} className="mb-10">
          <h2 className="mb-2 text-muted-foreground">{longDate(date)}</h2>
          <ul>{rows.map((a) => <li key={a.id} className="flex items-start gap-3.5 py-3 text-[1.0625rem]"><Initials name={a.who} /><span className="flex-1 pt-1.5"><ActivityLine row={a} /></span><span className="pt-2 text-sm whitespace-nowrap text-muted-foreground">{a.time}</span></li>)}</ul>
        </section>
      ))}
    </div>
  );
}
