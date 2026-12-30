import { describe, expect, it } from "vitest";
import { reminderFor } from "./remind";

const camp = { price_cents: 4000, how_to_pay: "Send it to $example-youth." };
const leo = {
  first_name: "Leo",
  phone: "555-555-0111",
  is_minor: false,
  guardian_phone: null,
  status: "unpaid" as const,
  pay_method: null,
};
const words = (
  person: Parameters<typeof reminderFor>[0],
  settings: Parameters<typeof reminderFor>[2] = camp,
) =>
  decodeURIComponent(reminderFor(person, "Example Camp", settings)?.href.split("body=")[1] ?? "");

describe("reminderFor", () => {
  it("says a spot isn't saved yet, and how to pay", () => {
    expect(reminderFor(leo, "Example Camp", camp)?.href).toMatch(/^sms:\+15555550111\?&body=Hi%20Leo/);
    expect(words(leo)).toBe(
      "Hi Leo, this is SBC South Youth. Your spot for Example Camp isn't saved until we get $40. " +
        "Send it to $example-youth.",
    );
  });

  it("texts a parent instead when they're under 18", () => {
    const minor = { ...leo, is_minor: true, guardian_phone: "555-555-0211", status: "registered" as const };
    expect(reminderFor(minor, "Example Camp", camp)).toMatchObject({
      href: expect.stringMatching(/^sms:\+15555550211\?/),
      toParent: true,
    });
    expect(words(minor)).toBe(
      "Hi, this is SBC South Youth. Leo has a spot for Example Camp, and we still need $40. Send it to $example-youth.",
    );
  });

  it("only asks for the cash when that's how they're paying", () => {
    expect(words({ ...leo, status: "registered", pay_method: "cash" })).toBe(
      "Hi Leo, this is SBC South Youth. You have a spot for Example Camp, and we still need $40. " +
        "You can bring cash to youth.",
    );
  });

  it("works before there's a price", () => {
    expect(words(leo, { price_cents: null, how_to_pay: "Pay the fake account." })).toContain(
      "isn't saved until we get the payment.",
    );
  });
});
