import { describe, expect, it } from "vitest";
import { failures } from "@/content/forms";
import { signUpFailures } from "@/content/sign-ups";
import type { FormEnv } from "@/lib/env";
import { ELAPSED_FIELD, HONEYPOT_FIELD, MIN_FILL_MS, TURNSTILE_FIELD } from "@/lib/forms/guard";
import type { PaymentSave, PaymentSaved, RegistrationSave, RegistrationSaved } from "@/lib/supabase/admin";
import { handlePayment, handleSignUp, type PaymentDeps, type SignUpDeps } from "./submit";

const READY: FormEnv = {
  appEnv: "production",
  turnstileSecret: "0x4AAAAAAAexample-secret",
  ipSalt: "an-example-salt-that-is-long-enough",
  alertTo: null,
};
const IP = "203.0.113.7";
const ASKS = { emergency: true, food: true, other: true };
const PAY = { howToPay: "Pay the example way.", key: "example-key" };
const EVENT_ID = "00000000-0000-4000-8000-0000000000e1";

function form(changes: Record<string, string> = {}): FormData {
  const data = new FormData();
  const answers = {
    first_name: "Maya",
    last_name: "Example",
    phone: "555-555-0123",
    age: "adult",
    emergency_name: "Pat Example",
    emergency_phone: "555-555-0124",
    [ELAPSED_FIELD]: String(MIN_FILL_MS + 5000),
    [TURNSTILE_FIELD]: "good-token",
    ...changes,
  };
  for (const [name, value] of Object.entries(answers)) data.append(name, value);
  return data;
}

/** The database and Turnstile, recording what was saved and reported. */
function fakes(answer: RegistrationSaved, overrides: Partial<SignUpDeps> = {}) {
  const saved: RegistrationSave[] = [];
  const reports: string[] = [];
  const deps: SignUpDeps = {
    env: () => READY,
    ip: IP,
    verify: async (token) => token === "good-token",
    save: async (input) => {
      saved.push(input);
      return answer;
    },
    report: (source) => {
      reports.push(source);
    },
    ...overrides,
  };
  return { deps, saved, reports };
}

describe("handleSignUp", () => {
  it("saves someone and tells them how to pay", async () => {
    const { deps, saved } = fakes({ status: "unpaid", pay: PAY });
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toEqual({
      status: "sent",
      firstName: "Maya",
      place: "unpaid",
      pay: PAY,
    });
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ eventId: EVENT_ID, registration: { last_name: "Example", is_minor: false } });
  });

  it("saves only a hash of the sender's address", async () => {
    const { deps, saved } = fakes({ status: "waitlisted" });
    await handleSignUp(EVENT_ID, ASKS, form(), deps);
    expect(saved[0].ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(saved)).not.toContain(IP);
  });

  it("says when they were already on the list", async () => {
    const { deps } = fakes({ status: "already", pay: PAY });
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toMatchObject({ status: "sent", place: "already", pay: PAY });
  });

  it("refuses bad answers without saving", async () => {
    const { deps, saved } = fakes({ status: "waitlisted" });
    expect(await handleSignUp(EVENT_ID, ASKS, form({ age: "minor" }), deps)).toMatchObject({ status: "invalid" });
    expect(saved).toEqual([]);
  });

  it("fakes a yes for a bot, without how to pay", async () => {
    const { deps, saved } = fakes({ status: "unpaid", pay: PAY });
    expect(await handleSignUp(EVENT_ID, ASKS, form({ [HONEYPOT_FIELD]: "x" }), deps)).toMatchObject({
      status: "sent",
      pay: null,
    });
    expect(saved).toEqual([]);
  });

  it("refuses someone Turnstile turns away", async () => {
    const { deps, saved } = fakes({ status: "waitlisted" });
    expect(await handleSignUp(EVENT_ID, ASKS, form({ [TURNSTILE_FIELD]: "bad" }), deps)).toEqual({
      status: "failed",
      message: failures.notChecked,
    });
    expect(saved).toEqual([]);
  });

  it("never saves on staging, which shares production's database", async () => {
    const { deps, saved } = fakes(
      { status: "waitlisted" },
      { env: () => ({ ...READY, appEnv: "staging" }) },
    );
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toEqual({ status: "failed", message: signUpFailures.staging });
    expect(saved).toEqual([]);
  });

  it.each(["registered", "waitlisted"] as const)("says when someone is %s with nothing to pay", async (status) => {
    const { deps } = fakes({ status });
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toMatchObject({ place: status, pay: null });
  });

  it("says so when sign-ups are closed", async () => {
    const { deps } = fakes({ status: "closed" });
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toEqual({ status: "failed", message: signUpFailures.closed });
  });

  it("passes on the hourly limit's own words", async () => {
    const { deps } = fakes({ status: "limited", message: "Try again in an hour." });
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toEqual({ status: "failed", message: "Try again in an hour." });
  });

  it("reports a save that failed, and says it didn't go through", async () => {
    const { deps, reports } = fakes(
      { status: "closed" },
      {
        save: async () => {
          throw new Error("down");
        },
      },
    );
    expect(await handleSignUp(EVENT_ID, ASKS, form(), deps)).toEqual({ status: "failed", message: failures.notSaved });
    expect(reports).toEqual(["Event sign-up"]);
  });
});

describe("handlePayment", () => {
  function payment(fields: Record<string, string>): FormData {
    const data = new FormData();
    for (const [name, value] of Object.entries(fields)) data.append(name, value);
    return data;
  }

  function payFakes(answer: PaymentSaved | Error, env = READY) {
    const saved: PaymentSave[] = [];
    const reports: string[] = [];
    const deps: PaymentDeps = {
      env: () => env,
      ip: IP,
      save: async (input) => {
        saved.push(input);
        if (answer instanceof Error) throw answer;
        return answer;
      },
      report: (source) => {
        reports.push(source);
      },
    };
    return { deps, saved, reports };
  }

  const zelle = { method: "zelle", payer_name: "Pat Example" };

  it("gives someone their spot once they say they've paid", async () => {
    const { deps, saved } = payFakes({ status: "registered" });
    expect(await handlePayment("example-key", payment(zelle), deps)).toEqual({
      status: "sent",
      place: "registered",
      cash: false,
    });
    expect(saved).toEqual([
      { key: "example-key", method: "zelle", payerName: "Pat Example", ipHash: expect.stringMatching(/^[0-9a-f]{64}$/) },
    ]);
  });

  it("says when the last spot went first", async () => {
    const { deps } = payFakes({ status: "waitlisted" });
    expect(await handlePayment("example-key", payment({ method: "cash" }), deps)).toEqual({
      status: "sent",
      place: "waitlisted",
      cash: true,
    });
  });

  it("refuses a payment without a name, and never saves it", async () => {
    const { deps, saved } = payFakes({ status: "registered" });
    expect(await handlePayment("example-key", payment({ method: "zelle" }), deps)).toMatchObject({ status: "invalid" });
    expect(saved).toEqual([]);
  });

  it("never saves on staging", async () => {
    const { deps, saved } = payFakes({ status: "registered" }, { ...READY, appEnv: "staging" });
    expect(await handlePayment("example-key", payment(zelle), deps)).toEqual({
      status: "failed",
      message: signUpFailures.staging,
    });
    expect(saved).toEqual([]);
  });

  it("explains a key that no longer works, the hourly limit, and a save that failed", async () => {
    const send = (answer: PaymentSaved | Error) => {
      const { deps, reports } = payFakes(answer);
      return handlePayment("example-key", payment(zelle), deps).then((result) => ({ result, reports }));
    };
    expect((await send({ status: "closed" })).result).toEqual({ status: "failed", message: signUpFailures.payClosed });
    expect((await send({ status: "limited", message: "Try again in an hour." })).result).toEqual({
      status: "failed",
      message: "Try again in an hour.",
    });
    expect(await send(new Error("down"))).toEqual({
      result: { status: "failed", message: failures.notSaved },
      reports: ["Event payment"],
    });
  });
});
