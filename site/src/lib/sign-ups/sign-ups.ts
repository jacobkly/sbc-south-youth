import type { Database } from "@/lib/database.types";
import { formatMonthDay, type IsoDate } from "@/lib/dates";

/** An event's sign-ups, as the public pages know them. */
export type SignUps = {
  /** Full once every spot is taken. Closed when an owner turns it off, its last day is over, or the event starts. */
  state: "open" | "full" | "closed";
  minAge: number;
  /** How many can come. Left out when there's no limit. */
  spots?: number;
  /** The last day to sign up. */
  closesOn?: IsoDate;
};

type Row = Database["site"]["Functions"]["public_signups"]["Returns"][number];

/** The generated types call every column a function returns non-null. These two can be null. */
export type SignUpsRow = Pick<Row, "event_id" | "state" | "min_age"> & {
  spots: number | null;
  closes_on: string | null;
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
      } satisfies SignUps,
    ]),
  );
}

/** What to know before signing up, one short line each. */
export function signUpFacts({ minAge, spots, closesOn }: SignUps): string[] {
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
