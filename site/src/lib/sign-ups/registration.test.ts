import { describe, expect, it } from "vitest";
import { checkRegistration as check, readRegistration, type RegistrationInput } from "./registration";

const everything = { emergency: true, food: true, other: true };
const checkRegistration = (input: RegistrationInput) => check(input, everything);

const adult = {
  first_name: "Maya",
  last_name: "Example",
  phone: "555-555-0123",
  age: "adult",
  emergency_name: "Pat Example",
  emergency_phone: "555-555-0124",
};
const minor = {
  ...adult,
  age: "minor",
  guardian_name: "Pat Example",
  guardian_phone: "555-555-0124",
  guardian_agreed: "yes",
};

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
}

describe("readRegistration", () => {
  it("trims the answers and leaves out blanks and fields it doesn't know", () => {
    expect(readRegistration(form({ first_name: "  Maya ", email: "  ", status: "registered" }))).toEqual({
      first_name: "Maya",
    });
  });
});

describe("checkRegistration", () => {
  it("takes an adult without parent answers or an email", () => {
    expect(checkRegistration(adult)).toEqual({
      ok: true,
      registration: {
        first_name: "Maya",
        last_name: "Example",
        phone: "555-555-0123",
        emergency_name: "Pat Example",
        emergency_phone: "555-555-0124",
        is_minor: false,
      },
    });
  });

  it("takes a minor whose parent said yes", () => {
    expect(checkRegistration(minor)).toMatchObject({
      ok: true,
      registration: { is_minor: true, guardian_name: "Pat Example", guardian_agreed: true },
    });
  });

  it("drops leftover parent answers from an adult", () => {
    const result = checkRegistration({ ...minor, age: "adult" });
    expect(result.ok && Object.keys(result.registration)).not.toContain("guardian_name");
  });

  it("names every missing answer at once", () => {
    const result = checkRegistration({});
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual([
      "age",
      "emergency_name",
      "emergency_phone",
      "first_name",
      "last_name",
      "phone",
    ]);
  });

  it("needs a minor's parent, their phone, and their yes", () => {
    expect(checkRegistration({ ...adult, age: "minor" })).toEqual({
      ok: false,
      errors: {
        guardian_name: "Add your parent or guardian's name.",
        guardian_phone: "Add their phone number.",
        guardian_agreed: "Your parent or guardian has to say yes first.",
      },
    });
  });

  it("asks for an area code, and for an email that looks like one", () => {
    expect(checkRegistration({ ...adult, phone: "555-0123", email: "maya" })).toEqual({
      ok: false,
      errors: { phone: "Add the area code, like 555-555-0123.", email: "That email doesn't look right." },
    });
  });

  it("takes the two optional notes, up to 500 characters each", () => {
    const notes = { food_note: "No peanuts", other_note: "x".repeat(500) };
    expect(checkRegistration({ ...adult, ...notes })).toMatchObject({ ok: true, registration: notes });
    expect(checkRegistration({ ...minor, food_note: "x".repeat(501), other_note: "x".repeat(501) })).toEqual({
      ok: false,
      errors: { food_note: "Keep it under 500 characters.", other_note: "Keep it under 500 characters." },
    });
  });

  it("counts a line break as one character, like the page does", () => {
    const data = new FormData();
    data.append("food_note", "No peanuts\r\nNo milk");
    expect(readRegistration(data).food_note).toBe("No peanuts\nNo milk");
  });

  it("refuses an age that isn't one of the two", () => {
    expect(checkRegistration({ ...adult, age: "12" })).toEqual({ ok: false, errors: { age: "Pick your age." } });
  });

  it("skips what the event doesn't ask, and drops an answer to it", () => {
    const { emergency_name, emergency_phone, ...rest } = adult;
    const nothing = { emergency: false, food: false, other: false };
    const result = check({ ...rest, emergency_name, food_note: "No nuts" }, nothing);
    expect(result).toMatchObject({ ok: true });
    expect(JSON.stringify(result)).not.toMatch(/emergency|food/);
    expect(check({ ...rest, emergency_phone }, { ...nothing, emergency: true })).toMatchObject({ ok: false });
  });
});
