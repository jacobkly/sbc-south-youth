import { describe, expect, it } from "vitest";
import { checkPerson, personValues, type PersonValues } from "./person";

const adult: PersonValues = {
  ...personValues(null),
  firstName: " Nadia ",
  lastName: "Example",
  phone: "555-555-0142",
  age: "adult",
};
const minor: PersonValues = {
  ...adult,
  age: "minor",
  guardianName: "Pat Example",
  guardianPhone: "555-555-0199",
  guardianAgreed: true,
};
const errorsOf = (values: unknown) => {
  const result = checkPerson(values);
  return result.ok ? {} : result.errors;
};

describe("checkPerson", () => {
  it("needs only a name, a phone number, and an age for an adult", () => {
    expect(checkPerson(adult)).toEqual({
      ok: true,
      answers: { first_name: "Nadia", last_name: "Example", phone: "555-555-0142", is_minor: false },
    });
  });

  it("needs a parent who said yes for anyone under 18", () => {
    expect(checkPerson(minor)).toMatchObject({
      ok: true,
      answers: { is_minor: true, guardian_name: "Pat Example", guardian_phone: "555-555-0199", guardian_agreed: true },
    });
    expect(errorsOf({ ...adult, age: "minor" })).toEqual({
      guardianName: "Add a parent or guardian.",
      guardianPhone: "Add the parent's phone number.",
      guardianAgreed: "A parent has to say yes first.",
    });
  });

  it("leaves out a parent once they're an adult", () => {
    const result = checkPerson({ ...minor, age: "adult" });
    expect(result.ok && result.answers).not.toHaveProperty("guardian_name");
  });

  it("takes an emergency contact only with both halves", () => {
    expect(errorsOf({ ...adult, emergencyName: "Sam Example" })).toEqual({ emergencyPhone: "Add their phone number." });
    expect(errorsOf({ ...adult, emergencyPhone: "555-0100" })).toEqual({
      emergencyName: "Add who to call.",
      emergencyPhone: "Add the area code, like 555-555-0123.",
    });
  });

  it("checks the email and how long the notes are", () => {
    expect(errorsOf({ ...adult, email: "nadia", foodNote: "a".repeat(501) })).toEqual({
      email: "That email doesn't look right.",
      foodNote: "Keep it to 500 characters. This has 501.",
    });
  });

  it("reports every problem at once, whatever it's sent", () => {
    expect(Object.keys(errorsOf(null)).sort()).toEqual(["age", "firstName", "lastName", "phone"]);
  });
});
