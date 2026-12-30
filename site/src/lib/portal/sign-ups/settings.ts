import { formatDate, isIsoDate, laDateOf, type IsoDate } from "@/lib/dates";

/**
 * The rules behind an event's sign-up settings, kept apart from the database
 * so each case can be tested. RLS, the check constraints, and the
 * guard_event_signups trigger still check everything again.
 */

export const SIGN_UP_LIMITS = { minAge: 10, maxMinAge: 18, spots: 1000, howToPay: 500 };

export type SignUpSettings = {
  is_open: boolean;
  min_age: number;
  spots: number;
  closes_on: IsoDate | null;
  how_to_pay: string | null;
};

/** The form's fields, as it holds them. */
export type SettingsValues = { isOpen: boolean; minAge: string; spots: string; closesOn: string; howToPay: string };
export type SettingsErrors = Partial<Record<"minAge" | "spots" | "closesOn" | "howToPay", string>>;
export type SettingsCheck = { ok: true; row: SignUpSettings } | { ok: false; errors: SettingsErrors };

/** What the form starts with. A new event's sign-ups start closed, for 15 and up. */
export function settingsValues(settings: SignUpSettings | null): SettingsValues {
  if (!settings) return { isOpen: false, minAge: "15", spots: "", closesOn: "", howToPay: "" };
  return {
    isOpen: settings.is_open,
    minAge: String(settings.min_age),
    spots: String(settings.spots),
    closesOn: settings.closes_on ?? "",
    howToPay: settings.how_to_pay ?? "",
  };
}

/** The settings to save, or what's wrong with each. `taken` is how many people already have a spot. */
export function checkSettings(values: unknown, startsAt: string, taken: number): SettingsCheck {
  const source = values && typeof values === "object" ? (values as Record<string, unknown>) : {};
  const text = (key: keyof SettingsValues) => {
    const value = source[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const isOpen = source.isOpen === true;
  const minAge = text("minAge");
  const spots = text("spots").replace(/,/g, "");
  const closesOn = text("closesOn");
  const howToPay = text("howToPay");
  const errors: SettingsErrors = {};

  if (!/^\d{1,3}$/.test(minAge) || Number(minAge) < SIGN_UP_LIMITS.minAge || Number(minAge) > SIGN_UP_LIMITS.maxMinAge) {
    errors.minAge = `Enter an age from ${SIGN_UP_LIMITS.minAge} to ${SIGN_UP_LIMITS.maxMinAge}.`;
  }

  if (!spots) errors.spots = "Enter how many spots there are.";
  else if (!/^\d+$/.test(spots) || Number(spots) < 1) errors.spots = "Enter a whole number, like 40.";
  else if (Number(spots) > SIGN_UP_LIMITS.spots) errors.spots = "That's more than 1,000. Check the number.";
  else if (Number(spots) < taken) errors.spots = `${taken} people already have a spot, so there can't be fewer.`;

  const starts = laDateOf(startsAt);
  if (closesOn && !isIsoDate(closesOn)) errors.closesOn = "Pick a day.";
  else if (closesOn > starts) errors.closesOn = `Pick a day by ${formatDate(starts)}, when it starts.`;

  if (howToPay.length > SIGN_UP_LIMITS.howToPay) {
    errors.howToPay = `Keep it to ${SIGN_UP_LIMITS.howToPay} characters. This has ${howToPay.length}.`;
  } else if (isOpen && !howToPay) {
    errors.howToPay = "Say how to pay before you open sign-ups.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    row: {
      is_open: isOpen,
      min_age: Number(minAge),
      spots: Number(spots),
      closes_on: closesOn || null,
      how_to_pay: howToPay || null,
    },
  };
}
