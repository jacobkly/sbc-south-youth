/**
 * Sample data for the style lab. Every person, store, and amount is made up.
 * Totals come from the rows below, so no screen shows a number that doesn't
 * add up.
 */

export type Kind = "cafe" | "youth";
export type Status = "submitted" | "approved" | "needs_info" | "paid" | "rejected" | "draft";

export type Request = {
  ref: string;
  payee: string;
  vendor: string;
  what: string;
  kind: Kind;
  cents: number;
  /** The purchase date. */
  date: string;
  paid?: string;
  status: Status;
  receipt: boolean;
  tag?: string;
};

export type Income = {
  id: string;
  kind: Kind;
  title: string;
  note: string;
  cents: number;
  date: string;
  source: "Cafe week" | "Tithe" | "Event";
};

export const TODAY = "2026-12-29";

export const REQUESTS: Request[] = [
  { ref: "R-0131", payee: "Riley Example", vendor: "Test Market", what: "Snacks and drinks for Friday", kind: "youth", cents: 6418, date: "2026-12-26", status: "approved", receipt: true },
  { ref: "R-0130", payee: "Pat Example", vendor: "Sample Roasters", what: "Two bags of espresso beans", kind: "cafe", cents: 7250, date: "2026-12-22", status: "approved", receipt: true },
  { ref: "R-0132", payee: "Jordan Placeholder", vendor: "Test Depot", what: "Extension cords for the stage", kind: "youth", cents: 4899, date: "2026-12-27", status: "submitted", receipt: true },
  { ref: "R-0129", payee: "Casey Test", vendor: "Party Supply", what: "Christmas night plates and cups", kind: "youth", cents: 3165, date: "2026-12-19", status: "submitted", receipt: false, tag: "Christmas night" },
  { ref: "R-0128", payee: "Riley Example", vendor: "Corner Store", what: "Milk and oat milk", kind: "cafe", cents: 2284, date: "2026-12-18", status: "submitted", receipt: true },
  { ref: "R-0126", payee: "Pat Example", vendor: "Camp Example", what: "Winter camp deposit", kind: "youth", cents: 15000, date: "2026-12-15", status: "needs_info", receipt: false, tag: "Winter camp" },
  { ref: "R-0127", payee: "Alex Example", vendor: "Test Pizza", what: "Pizza for leaders meeting", kind: "youth", cents: 5840, date: "2026-12-16", paid: "2026-12-20", status: "paid", receipt: true },
  { ref: "R-0125", payee: "Jordan Placeholder", vendor: "Sample Roasters", what: "Syrups and cold brew", kind: "cafe", cents: 9315, date: "2026-12-11", paid: "2026-12-14", status: "paid", receipt: true },
  { ref: "R-0124", payee: "Casey Test", vendor: "Craft Store", what: "Ornament making night", kind: "youth", cents: 4720, date: "2026-12-10", paid: "2026-12-14", status: "paid", receipt: true, tag: "Christmas night" },
  { ref: "R-0123", payee: "Riley Example", vendor: "Test Market", what: "Hot chocolate and cookies", kind: "youth", cents: 3876, date: "2026-12-04", paid: "2026-12-06", status: "paid", receipt: false },
  { ref: "R-0122", payee: "Alex Example", vendor: "Paper Goods Test", what: "Cups, lids, and sleeves", kind: "cafe", cents: 11240, date: "2026-12-02", paid: "2026-12-06", status: "paid", receipt: true },
  { ref: "R-0121", payee: "Pat Example", vendor: "Gas Station", what: "Gas for the van", kind: "youth", cents: 6410, date: "2026-11-24", paid: "2026-11-29", status: "paid", receipt: true },
  { ref: "R-0120", payee: "Casey Test", vendor: "Grocery Outlet", what: "Thanksgiving potluck", kind: "youth", cents: 13265, date: "2026-11-20", paid: "2026-11-22", status: "paid", receipt: true, tag: "Potluck" },
  { ref: "R-0119", payee: "Jordan Placeholder", vendor: "Sample Roasters", what: "Beans and filters", kind: "cafe", cents: 14890, date: "2026-11-12", paid: "2026-11-15", status: "paid", receipt: true },
  { ref: "R-0118", payee: "Riley Example", vendor: "Corner Store", what: "Duplicate of R-0117", kind: "youth", cents: 1899, date: "2026-11-06", status: "rejected", receipt: false },
  { ref: "R-0117", payee: "Riley Example", vendor: "Corner Store", what: "Batteries and tape", kind: "youth", cents: 1899, date: "2026-11-06", paid: "2026-11-08", status: "paid", receipt: true },
];

export const INCOME: Income[] = [
  { id: "i12", kind: "cafe", title: "Cafe week", note: "Dec 21 – 27", cents: 18425, date: "2026-12-27", source: "Cafe week" },
  { id: "i11", kind: "youth", title: "Tithe", note: "Zelle", cents: 4000, date: "2026-12-25", source: "Tithe" },
  { id: "i10", kind: "cafe", title: "Cafe week", note: "Dec 14 – 20", cents: 24160, date: "2026-12-20", source: "Cafe week" },
  { id: "i9", kind: "youth", title: "Christmas bake sale", note: "Cash", cents: 21250, date: "2026-12-18", source: "Event" },
  { id: "i8", kind: "cafe", title: "Cafe week", note: "Dec 7 – 13", cents: 21935, date: "2026-12-13", source: "Cafe week" },
  { id: "i7", kind: "youth", title: "Tithe", note: "Cash", cents: 2500, date: "2026-12-11", source: "Tithe" },
  { id: "i6", kind: "cafe", title: "Cafe week", note: "Nov 30 – Dec 6", cents: 20780, date: "2026-12-06", source: "Cafe week" },
  { id: "i5", kind: "cafe", title: "Cafe week", note: "Nov 23 – 29", cents: 15240, date: "2026-11-29", source: "Cafe week" },
  { id: "i4", kind: "youth", title: "Tithe", note: "Zelle", cents: 6000, date: "2026-11-20", source: "Tithe" },
  { id: "i3", kind: "cafe", title: "Cafe week", note: "Nov 16 – 22", cents: 22875, date: "2026-11-22", source: "Cafe week" },
  { id: "i2", kind: "cafe", title: "Cafe week", note: "Nov 9 – 15", cents: 23510, date: "2026-11-15", source: "Cafe week" },
  { id: "i1", kind: "youth", title: "Car wash", note: "Cash", cents: 17350, date: "2026-11-08", source: "Event" },
];

export type Month = { key: string; short: string; long: string; cafe: number; youth: number; spent: number };

const EARLIER: [cafe: number, youth: number, spent: number][] = [
  [64025, 21000, 31240],
  [58510, 18050, 26875],
  [72040, 26000, 40560],
  [69015, 24075, 38830],
  [61030, 22540, 29015],
  [38260, 48000, 91590],
  [29540, 31025, 54060],
  [33215, 19030, 22045],
  [78020, 29550, 61075],
  [90560, 42010, 74290],
];

const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export const MONTHS: Month[] = LONG.map((long, index) => {
  const key = `2026-${String(index + 1).padStart(2, "0")}`;
  const earlier = EARLIER[index];
  const came = (kind: Kind) => sum(INCOME.filter((i) => i.kind === kind && i.date.startsWith(key)).map((i) => i.cents));
  return {
    key,
    short: long.slice(0, 3),
    long,
    cafe: earlier ? earlier[0] : came("cafe"),
    youth: earlier ? earlier[1] : came("youth"),
    spent: earlier ? earlier[2] : sum(REQUESTS.filter((r) => r.paid?.startsWith(key)).map((r) => r.cents)),
  };
});

export type Period = "month" | "quarter" | "year";
export type Totals = { cafe: number; youth: number; income: number; spent: number; left: number };

export function totals(months: Month[]): Totals {
  const cafe = sum(months.map((m) => m.cafe));
  const youth = sum(months.map((m) => m.youth));
  const spent = sum(months.map((m) => m.spent));
  return { cafe, youth, income: cafe + youth, spent, left: cafe + youth - spent };
}

/** The months a period covers, ending with the one at `end`. */
export function periodMonths(period: Period, end: number): { from: number; to: number; label: string } {
  if (period === "month") return { from: end, to: end, label: LONG[end] };
  if (period === "year") return { from: 0, to: 11, label: "2026" };
  const quarter = Math.floor(end / 3);
  return { from: quarter * 3, to: quarter * 3 + 2, label: `Q${quarter + 1} 2026` };
}

export type Payee = { name: string; cents: number; count: number };

/** People by how much they were paid back, from the sample requests. */
export const PAYEES: Payee[] = Object.values(
  REQUESTS.filter((r) => r.status === "paid").reduce<Record<string, Payee>>((all, r) => {
    const payee = (all[r.payee] ??= { name: r.payee, cents: 0, count: 0 });
    payee.cents += r.cents;
    payee.count += 1;
    return all;
  }, {}),
).sort((a, b) => b.cents - a.cents);

export const ACTIVITY = [
  { id: "a1", date: "2026-12-29", time: "9:12 AM", who: "Alex Example", what: "approved", ref: "R-0131" },
  { id: "a2", date: "2026-12-29", time: "9:10 AM", who: "Alex Example", what: "approved", ref: "R-0130" },
  { id: "a3", date: "2026-12-27", time: "6:44 PM", who: "Jordan Placeholder", what: "submitted", ref: "R-0132" },
  { id: "a4", date: "2026-12-27", time: "2:05 PM", who: "Alex Example", what: "added a cafe week", ref: "Dec 21 – 27" },
  { id: "a5", date: "2026-12-20", time: "11:31 AM", who: "Alex Example", what: "paid", ref: "R-0127" },
  { id: "a6", date: "2026-12-19", time: "8:20 PM", who: "Casey Test", what: "submitted", ref: "R-0129" },
  { id: "a7", date: "2026-12-16", time: "4:02 PM", who: "Alex Example", what: "asked about", ref: "R-0126" },
];

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (cents: number) => usd.format(cents / 100).replace("-", "−");

const day = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
export const shortDate = (date: string) => day(date, { month: "short", day: "numeric" });
export const longDate = (date: string) => day(date, { weekday: "long", month: "long", day: "numeric" });
export const monthName = (date: string) => day(date, { month: "long" });

export function groupBy<T>(rows: T[], key: (row: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return [...groups];
}

/** What changed since the month before, in sentences worked out from the totals. */
export function findings(end: number): string[] {
  if (end === 0) return [];
  const now = totals([MONTHS[end]]);
  const before = totals([MONTHS[end - 1]]);
  const last = MONTHS[end - 1].long;
  const change = (name: string, a: number, b: number) =>
    a === b ? `${name} matched ${last}` : `${name} ${a > b ? "up" : "down"} ${money(Math.abs(a - b))} from ${last}`;
  const cafe = now.cafe - before.cafe;
  const youth = now.youth - before.youth;
  const [bigger, amount] = Math.abs(cafe) >= Math.abs(youth) ? ["cafe", cafe] : ["youth", youth];
  const best = MONTHS.slice(0, end + 1).reduce((a, b) => (totals([b]).left > totals([a]).left ? b : a));
  return [
    `${change("Income is", now.income, before.income)}. The biggest change was ${bigger}, ${amount >= 0 ? "up" : "down"} ${money(Math.abs(amount))}.`,
    `${change("Spending is", now.spent, before.spent)}.`,
    best.key === MONTHS[end].key
      ? `${best.long} is the best month so far this year.`
      : `${best.long} is still the best month this year, with ${money(totals([best]).left)} left over.`,
  ];
}
