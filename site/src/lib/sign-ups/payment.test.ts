import { describe, expect, it } from "vitest";
import { checkPayment } from "./payment";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
}

describe("checkPayment", () => {
  it("takes a payment with the name on the account", () => {
    expect(checkPayment(form({ method: "zelle", payer_name: " Pat Example " }))).toEqual({
      ok: true,
      payment: { method: "zelle", payerName: "Pat Example" },
    });
  });

  it("takes cash without a name, and drops one left over", () => {
    expect(checkPayment(form({ method: "cash", payer_name: "Pat Example" }))).toEqual({
      ok: true,
      payment: { method: "cash", payerName: "" },
    });
  });

  it("asks how they're paying, and refuses a way it doesn't know", () => {
    expect(checkPayment(form({}))).toMatchObject({ ok: false, errors: { method: expect.any(String) } });
    expect(checkPayment(form({ method: "card" }))).toMatchObject({ ok: false, errors: { method: expect.any(String) } });
  });

  it("needs the name on the account, up to 80 characters", () => {
    expect(checkPayment(form({ method: "cash_app" }))).toMatchObject({
      ok: false,
      errors: { payer_name: "Add the name on the account." },
    });
    expect(checkPayment(form({ method: "cash_app", payer_name: "x".repeat(81) }))).toMatchObject({ ok: false });
  });
});
