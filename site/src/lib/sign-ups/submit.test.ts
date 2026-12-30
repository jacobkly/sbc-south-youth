import { describe, expect, it } from "vitest";
import { failures } from "@/content/forms";
import { signUpFailures } from "@/content/sign-ups";
import type { FormEnv } from "@/lib/env";
import { ELAPSED_FIELD, HONEYPOT_FIELD, MIN_FILL_MS, TURNSTILE_FIELD } from "@/lib/forms/guard";
import type { RegistrationSave, RegistrationSaved } from "@/lib/supabase/admin";
import { handleSignUp, type SignUpDeps } from "./submit";

const READY: FormEnv = {
  appEnv: "production",
  turnstileSecret: "0x4AAAAAAAexample-secret",
  ipSalt: "an-example-salt-that-is-long-enough",
  alertTo: null,
};
const IP = "203.0.113.7";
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
  it("puts someone on the waitlist and tells them how to pay", async () => {
    const { deps, saved } = fakes({ status: "waitlisted", howToPay: "Pay the example way." });
    expect(await handleSignUp(EVENT_ID, form(), deps)).toEqual({
      status: "sent",
      firstName: "Maya",
      already: false,
      howToPay: "Pay the example way.",
    });
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ eventId: EVENT_ID, registration: { last_name: "Example", is_minor: false } });
  });

  it("saves only a hash of the sender's address", async () => {
    const { deps, saved } = fakes({ status: "waitlisted", howToPay: null });
    await handleSignUp(EVENT_ID, form(), deps);
    expect(saved[0].ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(saved)).not.toContain(IP);
  });

  it("says when they were already on the list", async () => {
    const { deps } = fakes({ status: "already", howToPay: null });
    expect(await handleSignUp(EVENT_ID, form(), deps)).toMatchObject({ status: "sent", already: true });
  });

  it("refuses bad answers without saving", async () => {
    const { deps, saved } = fakes({ status: "waitlisted", howToPay: null });
    expect(await handleSignUp(EVENT_ID, form({ age: "minor" }), deps)).toMatchObject({ status: "invalid" });
    expect(saved).toEqual([]);
  });

  it("fakes a yes for a bot, without how to pay", async () => {
    const { deps, saved } = fakes({ status: "waitlisted", howToPay: "Pay the example way." });
    expect(await handleSignUp(EVENT_ID, form({ [HONEYPOT_FIELD]: "x" }), deps)).toMatchObject({
      status: "sent",
      howToPay: null,
    });
    expect(saved).toEqual([]);
  });

  it("refuses someone Turnstile turns away", async () => {
    const { deps, saved } = fakes({ status: "waitlisted", howToPay: null });
    expect(await handleSignUp(EVENT_ID, form({ [TURNSTILE_FIELD]: "bad" }), deps)).toEqual({
      status: "failed",
      message: failures.notChecked,
    });
    expect(saved).toEqual([]);
  });

  it("never saves on staging, which shares production's database", async () => {
    const { deps, saved } = fakes(
      { status: "waitlisted", howToPay: null },
      { env: () => ({ ...READY, appEnv: "staging" }) },
    );
    expect(await handleSignUp(EVENT_ID, form(), deps)).toEqual({ status: "failed", message: signUpFailures.staging });
    expect(saved).toEqual([]);
  });

  it.each(["full", "closed"] as const)("says so when sign-ups are %s", async (status) => {
    const { deps } = fakes({ status });
    expect(await handleSignUp(EVENT_ID, form(), deps)).toEqual({ status: "failed", message: signUpFailures[status] });
  });

  it("passes on the hourly limit's own words", async () => {
    const { deps } = fakes({ status: "limited", message: "Try again in an hour." });
    expect(await handleSignUp(EVENT_ID, form(), deps)).toEqual({ status: "failed", message: "Try again in an hour." });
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
    expect(await handleSignUp(EVENT_ID, form(), deps)).toEqual({ status: "failed", message: failures.notSaved });
    expect(reports).toEqual(["Event sign-up"]);
  });
});
