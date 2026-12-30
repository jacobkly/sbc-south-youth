import { formatDate, isIsoDate, laDateOf, type IsoDate } from "@/lib/dates";
import { centsToInput, formatPrice, parseCents } from "@/lib/money";

/**
 * The rules behind an event's sign-up settings, kept apart from the database
 * so each case can be tested. RLS, the check constraints, and the
 * guard_event_signups trigger still check everything again.
 */

export const SIGN_UP_LIMITS = { minAge: 10, maxMinAge: 18, spots: 1000, priceCents: 100_000, howToPay: 500 };

export type SignUpSettings = {
  is_open: boolean;
  min_age: number;
  /** Null when there's no limit. */
  spots: number | null;
  closes_on: IsoDate | null;
  price_cents: number | null;
  how_to_pay: string | null;
  ask_emergency: boolean;
  ask_food: boolean;
  ask_other: boolean;
};

/** The event editor's sign-up fields, as it holds them. */
export type SettingsValues = {
  /** Whether people need to sign up. The rest only counts when they do. */
  isOpen: boolean;
  /** Empty when it's free. */
  price: string;
  howToPay: string;
  spots: string;
  minAge: string;
  closesOn: string;
  askEmergency: boolean;
  askFood: boolean;
  askOther: boolean;
};
export type SettingsErrors = Partial<Record<"price" | "howToPay" | "spots" | "minAge" | "closesOn", string>>;
export type SettingsCheck = { ok: true; row: SignUpSettings } | { ok: false; errors: SettingsErrors };

/** Whether an event costs nothing. One with a way to pay but no price yet still costs something. */
export function isFree(settings: Pick<SignUpSettings, "price_cents" | "how_to_pay">): boolean {
  return settings.price_cents === null && settings.how_to_pay === null;
}

/** What the event page says it costs when people sign up for it. */
export function signUpCost(values: Pick<SettingsValues, "price">): string {
  const cents = parseCents(values.price.trim());
  return cents === null ? "Free" : formatPrice(cents);
}

/** What the editor starts with. Most events don't need sign-ups, so they start off, for 15 and up once they're on. */
export function settingsValues(settings: SignUpSettings | null): SettingsValues {
  if (!settings) {
    return {
      isOpen: false,
      price: "",
      howToPay: "",
      spots: "",
      minAge: "15",
      closesOn: "",
      askEmergency: true,
      askFood: true,
      askOther: true,
    };
  }
  return {
    isOpen: settings.is_open,
    price: settings.price_cents === null ? "" : centsToInput(settings.price_cents),
    howToPay: settings.how_to_pay ?? "",
    spots: settings.spots === null ? "" : String(settings.spots),
    minAge: String(settings.min_age),
    closesOn: settings.closes_on ?? "",
    askEmergency: settings.ask_emergency,
    askFood: settings.ask_food,
    askOther: settings.ask_other,
  };
}

/** The same sign-ups for a new event like it. Its last day belonged to the old dates. */
export function copySettings(values: SettingsValues): SettingsValues {
  return { ...values, closesOn: "" };
}

/**
 * The settings to save once people need to sign up, or what's wrong with
 * each. `taken` is how many people already have a spot.
 */
export function checkSettings(values: unknown, startsAt: string, taken: number): SettingsCheck {
  const source = values && typeof values === "object" ? (values as Record<string, unknown>) : {};
  const text = (key: keyof SettingsValues) => {
    const value = source[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const price = parseCents(text("price"));
  const howToPay = text("howToPay");
  const spots = text("spots").replace(/,/g, "");
  const minAge = text("minAge");
  const closesOn = text("closesOn");
  const errors: SettingsErrors = {};

  // No price means it's free, so a way to pay left in the form doesn't count.
  const costs = text("price") !== "";
  if (costs) {
    if (price === null) errors.price = "Enter an amount, like 40, or leave it empty if it's free.";
    else if (price > SIGN_UP_LIMITS.priceCents) errors.price = "That's more than $1,000. Check the price.";

    if (howToPay.length > SIGN_UP_LIMITS.howToPay) {
      errors.howToPay = `Keep it to ${SIGN_UP_LIMITS.howToPay} characters. This has ${howToPay.length}.`;
    } else if (!howToPay) {
      errors.howToPay = "Say how to pay.";
    }
  }

  if (spots) {
    if (!/^\d+$/.test(spots) || Number(spots) < 1) errors.spots = "Enter a whole number, like 40.";
    else if (Number(spots) > SIGN_UP_LIMITS.spots) errors.spots = "That's more than 1,000. Check the number.";
    else if (Number(spots) < taken) {
      const have = taken === 1 ? "1 person already has a spot" : `${taken} people already have a spot`;
      errors.spots = `${have}, so there can't be fewer.`;
    }
  }

  if (!/^\d{1,3}$/.test(minAge) || Number(minAge) < SIGN_UP_LIMITS.minAge || Number(minAge) > SIGN_UP_LIMITS.maxMinAge) {
    errors.minAge = `Enter an age from ${SIGN_UP_LIMITS.minAge} to ${SIGN_UP_LIMITS.maxMinAge}.`;
  }

  const starts = laDateOf(startsAt);
  if (closesOn && !isIsoDate(closesOn)) errors.closesOn = "Pick a day.";
  else if (closesOn > starts) errors.closesOn = `Pick a day by ${formatDate(starts)}, when it starts.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    row: {
      is_open: true,
      min_age: Number(minAge),
      spots: spots ? Number(spots) : null,
      closes_on: closesOn || null,
      price_cents: costs ? price : null,
      how_to_pay: costs ? howToPay : null,
      ask_emergency: source.askEmergency !== false,
      ask_food: source.askFood !== false,
      ask_other: source.askOther !== false,
    },
  };
}
