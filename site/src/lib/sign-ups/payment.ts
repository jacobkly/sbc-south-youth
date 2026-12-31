import { limits } from "@/lib/forms/schemas";

/**
 * How someone says they're paying for an event. The page and the server
 * action check it with these same rules, and the database checks it once
 * more. Nothing here moves money: an owner looks for it by name later.
 */

export const payMethods = ["cash_app", "zelle", "cash"] as const;
export type Method = (typeof payMethods)[number];

export type PaymentField = "method" | "payer_name";
export type PaymentErrors = Partial<Record<PaymentField, string>>;

/** `payerName` is whose account it came from. Cash has none. */
export type Payment = { method: Method; payerName: string };

export type PaymentCheck = { ok: true; payment: Payment } | { ok: false; errors: PaymentErrors };

/** Checks the answers, whether from the page or the server action. */
export function checkPayment(data: FormData): PaymentCheck {
  const picked = data.get("method");
  const method = payMethods.find((known) => known === picked);
  if (!method) return { ok: false, errors: { method: "Pick how you’re paying." } };
  if (method === "cash") return { ok: true, payment: { method, payerName: "" } };

  const name = data.get("payer_name");
  const payerName = typeof name === "string" ? name.trim() : "";
  if (!payerName) return { ok: false, errors: { payer_name: "Add the name on the account." } };
  if (payerName.length > limits.name) {
    return { ok: false, errors: { payer_name: `Keep it under ${limits.name} characters.` } };
  }
  return { ok: true, payment: { method, payerName } };
}
