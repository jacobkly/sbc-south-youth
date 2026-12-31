import type { Database } from "@/lib/database.types";
import { formatMonthDay, type IsoDate } from "@/lib/dates";
import { formatPrice } from "@/lib/money";

/** The questions an event can leave out. */
export type Asks = { emergency: boolean; food: boolean; other: boolean };

/** An event's sign-ups, as the public pages know them. */
export type SignUps = {
  /** Full once every spot is taken, which starts a waitlist. Closed once its last day is over or the event starts. */
  state: "open" | "full" | "closed";
  minAge: number;
  /** How many can come. Left out when there's no limit. */
  spots?: number;
  /** The last day to sign up. */
  closesOn?: IsoDate;
  /** "$40". Left out when it's free. How to pay only comes with signing up. */
  price?: string;
  asks: Asks;
};

type Row = Database["site"]["Functions"]["public_signups"]["Returns"][number];

/** The generated types call every column a function returns non-null. These three can be null. */
export type SignUpsRow = Omit<Row, "spots" | "closes_on" | "price_cents"> & {
  spots: number | null;
  closes_on: string | null;
  price_cents: number | null;
};

/** Each event's sign-ups, by the event's id. A state this version doesn't know counts as closed. */
export function signUpsByEvent(rows: SignUpsRow[]): Record<string, SignUps> {
  return Object.fromEntries(
    rows.map((row) => [
      row.event_id,
      {
        state: row.state === "open" || row.state === "full" ? row.state : "closed",
        minAge: row.min_age,
        ...(row.spots && { spots: row.spots }),
        ...(row.closes_on && { closesOn: row.closes_on }),
        ...(row.price_cents && { price: formatPrice(row.price_cents) }),
        asks: { emergency: row.ask_emergency, food: row.ask_food, other: row.ask_other },
      } satisfies SignUps,
    ]),
  );
}

/** What to know before signing up, one short line each. */
export function signUpFacts({ minAge, spots, closesOn }: Pick<SignUps, "minAge" | "spots" | "closesOn">): string[] {
  return [
    `Ages ${minAge} and up`,
    ...(spots ? [`${spots} ${spots === 1 ? "spot" : "spots"}`] : []),
    ...(closesOn ? [`Sign up by ${formatMonthDay(closesOn)}`] : []),
  ];
}

/** The two answers to "How old are you?" */
export function ageChoices(minAge: number): { value: "minor" | "adult"; label: string }[] {
  const adult = { value: "adult" as const, label: "18 or older" };
  if (minAge >= 18) return [adult];
  return [{ value: "minor", label: minAge === 17 ? "17" : `${minAge} to 17` }, adult];
}

export const signUpPath = (slug: string) => `/events/${slug}/sign-up`;
