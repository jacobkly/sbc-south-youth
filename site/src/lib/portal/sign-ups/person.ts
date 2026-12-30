import { isPhone, limits } from "@/lib/forms/schemas";
import type { Registration } from "./list";

/**
 * The form an owner fills in to add someone by hand, or to fix an answer.
 * site.add_registration() and site.update_registration() check it all again.
 */

export type PersonValues = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  age: "" | "minor" | "adult";
  guardianName: string;
  guardianPhone: string;
  guardianAgreed: boolean;
  emergencyName: string;
  emergencyPhone: string;
  foodNote: string;
  otherNote: string;
};

/** In the order they're on the form, so the first problem gets the focus. */
export const PERSON_FIELDS = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "age",
  "guardianName",
  "guardianPhone",
  "guardianAgreed",
  "emergencyName",
  "emergencyPhone",
  "foodNote",
  "otherNote",
] as const satisfies readonly (keyof PersonValues)[];

export type PersonErrors = Partial<Record<keyof PersonValues, string>>;

/** The answers as the database takes them. */
export type PersonAnswers = {
  first_name: string;
  last_name: string;
  phone: string;
  is_minor: boolean;
  email?: string;
  guardian_name?: string;
  guardian_phone?: string;
  guardian_agreed?: true;
  emergency_name?: string;
  emergency_phone?: string;
  food_note?: string;
  other_note?: string;
};

export type PersonCheck = { ok: true; answers: PersonAnswers } | { ok: false; errors: PersonErrors };

export function personValues(person: Registration | null): PersonValues {
  return {
    firstName: person?.first_name ?? "",
    lastName: person?.last_name ?? "",
    phone: person?.phone ?? "",
    email: person?.email ?? "",
    age: person ? (person.is_minor ? "minor" : "adult") : "",
    guardianName: person?.guardian_name ?? "",
    guardianPhone: person?.guardian_phone ?? "",
    guardianAgreed: person?.guardian_agreed ?? false,
    emergencyName: person?.emergency_name ?? "",
    emergencyPhone: person?.emergency_phone ?? "",
    foodNote: person?.food_note ?? "",
    otherNote: person?.other_note ?? "",
  };
}

const BAD_PHONE = "Add the area code, like 555-555-0123.";
const LONG_NAME = `Keep it under ${limits.name} characters.`;

export function checkPerson(values: unknown): PersonCheck {
  const source = values && typeof values === "object" ? (values as Record<string, unknown>) : {};
  const text = (key: keyof PersonValues) => {
    const value = source[key];
    return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  };
  const errors: PersonErrors = {};
  const name = (key: keyof PersonValues, missing: string) => {
    const value = text(key);
    if (!value) errors[key] = missing;
    else if (value.length > limits.name) errors[key] = LONG_NAME;
    return value;
  };
  const phone = (key: keyof PersonValues, missing: string) => {
    const value = text(key);
    if (!value) errors[key] = missing;
    else if (!isPhone(value) || value.length > limits.phone) errors[key] = BAD_PHONE;
    return value;
  };
  const note = (key: keyof PersonValues) => {
    const value = text(key);
    if (value.length > limits.note) errors[key] = `Keep it to ${limits.note} characters. This has ${value.length}.`;
    return value;
  };

  const answers: PersonAnswers = {
    first_name: name("firstName", "Add their first name."),
    last_name: name("lastName", "Add their last name."),
    phone: phone("phone", "Add their phone number."),
    is_minor: source.age === "minor",
  };

  const email = text("email");
  if (email && (email.length > limits.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    errors.email = "That email doesn't look right.";
  } else if (email) answers.email = email;

  if (source.age !== "minor" && source.age !== "adult") errors.age = "Choose their age.";
  if (answers.is_minor) {
    answers.guardian_name = name("guardianName", "Add a parent or guardian.");
    answers.guardian_phone = phone("guardianPhone", "Add the parent's phone number.");
    if (source.guardianAgreed === true) answers.guardian_agreed = true;
    else errors.guardianAgreed = "A parent has to say yes first.";
  }

  // A leader may not have an emergency contact yet, but half of one is no use.
  if (text("emergencyName") || text("emergencyPhone")) {
    answers.emergency_name = name("emergencyName", "Add who to call.");
    answers.emergency_phone = phone("emergencyPhone", "Add their phone number.");
  }

  const food = note("foodNote");
  if (food) answers.food_note = food;
  const other = note("otherNote");
  if (other) answers.other_note = other;

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, answers };
}
