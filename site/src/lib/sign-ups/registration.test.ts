import { describe, expect, it } from "vitest";
import { checkRegistration, readRegistration } from "./registration";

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

  it("refuses an age that isn't one of the two", () => {
    expect(checkRegistration({ ...adult, age: "12" })).toEqual({ ok: false, errors: { age: "Pick your age." } });
  });
});
