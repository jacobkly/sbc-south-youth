import * as z from "zod/mini";
import { isPhone, limits } from "@/lib/forms/schemas";
import type { Asks } from "./sign-ups";

/**
 * An event sign-up's questions. The page and the server action check them
 * with these same rules, and the database checks them once more. It's
 * zod/mini because it ships to the browser.
 *
 * Keep the Privacy page's list (content/privacy.ts) in step with the
 * fields here.
 */

/** Under 18 brings up the parent questions. We ask for an age group, never a birth date. */
export const ageGroups = ["minor", "adult"] as const;
export type AgeGroup = (typeof ageGroups)[number];

const personFields = [
  "first_name",
  "last_name",
  "phone",
  "email",
  "age",
  "emergency_name",
  "emergency_phone",
  "food_note",
  "other_note",
] as const;
const guardianFields = ["guardian_name", "guardian_phone", "guardian_agreed"] as const;
const fields = [...personFields, ...guardianFields] as const;

export type RegistrationField = (typeof fields)[number];
export type RegistrationInput = Partial<Record<RegistrationField, string>>;
export type RegistrationErrors = Partial<Record<RegistrationField, string>>;

/** A sign-up that passed every check, with the names `site.submit_registration()` takes. */
export type Registration = {
  first_name: string;
  last_name: string;
  phone: string;
  email?: string;
  is_minor: boolean;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_agreed?: true;
  emergency_name?: string;
  emergency_phone?: string;
  food_note?: string;
  other_note?: string;
};

export type RegistrationCheck =
  | { ok: true; registration: Registration }
  | { ok: false; errors: RegistrationErrors };

/** Reads the answers, whether from the page or the server action: trimmed, with blanks left out. */
export function readRegistration(data: FormData): RegistrationInput {
  const input: RegistrationInput = {};
  for (const field of fields) {
    const value = data.get(field);
    // Browsers send a line break as \r\n, but a textarea counts it as one.
    const text = typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
    if (text) input[field] = text;
  }
  return input;
}

const badEmail = "That email doesn't look right.";

const name = (missing: string) =>
  z.string({ error: missing }).check(z.maxLength(limits.name, `Keep it under ${limits.name} characters.`));

const phone = (missing: string) =>
  z.string({ error: missing }).check(z.refine(isPhone, "Add the area code, like 555-555-0123."));

const note = z.optional(z.string().check(z.maxLength(limits.note, `Keep it under ${limits.note} characters.`)));

const person = {
  first_name: name("Add your first name."),
  last_name: name("Add your last name."),
  phone: phone("Add your phone number."),
  email: z.optional(z.email(badEmail).check(z.maxLength(limits.email, badEmail))),
  age: z.enum(ageGroups, "Pick your age."),
  food_note: note,
  other_note: note,
};

const guardian = {
  guardian_name: name("Add your parent or guardian's name."),
  guardian_phone: phone("Add their phone number."),
  guardian_agreed: z.literal("yes", "Your parent or guardian has to say yes first."),
};

const emergency = {
  emergency_name: name("Add someone we can call."),
  emergency_phone: phone("Add their phone number."),
};
const noEmergency = { emergency_name: z.optional(z.string()), emergency_phone: z.optional(z.string()) };

/** The answers to what this event asks. The page never sends the others, but anyone can. */
function asked(input: RegistrationInput, asks: Asks): RegistrationInput {
  const kept = { ...input };
  if (!asks.emergency) {
    delete kept.emergency_name;
    delete kept.emergency_phone;
  }
  if (!asks.food) delete kept.food_note;
  if (!asks.other) delete kept.other_note;
  return kept;
}

/** Checks the answers, and reports every problem at once, each under its field. */
export function checkRegistration(answered: RegistrationInput, asks: Asks): RegistrationCheck {
  const input = asked(answered, asks);
  const adult = z.object({ ...person, ...(asks.emergency ? emergency : noEmergency) });

  if (input.age === "minor") {
    const parsed = z.object({ ...adult.shape, ...guardian }).safeParse(input);
    if (!parsed.success) return { ok: false, errors: problems(parsed.error) };
    const { age, ...answers } = parsed.data;
    return { ok: true, registration: { ...answers, is_minor: age === "minor", guardian_agreed: true } };
  }

  // Drops any parent answers left over from picking the other age first.
  const parsed = adult.safeParse(input);
  if (!parsed.success) return { ok: false, errors: problems(parsed.error) };
  const { age, ...answers } = parsed.data;
  return { ok: true, registration: { ...answers, is_minor: age === "minor" } };
}

function problems(error: z.core.$ZodError): RegistrationErrors {
  const errors: RegistrationErrors = {};
  for (const issue of error.issues) errors[issue.path[0] as RegistrationField] ??= issue.message;
  return errors;
}
