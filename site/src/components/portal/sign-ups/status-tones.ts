import type { Tone } from "@/components/portal/rows";
import type { RegistrationStatus } from "@/lib/portal/sign-ups/list";

/** Each status's color: waiting to pay, paid, and out. */
export const STATUS_TONES: Record<RegistrationStatus, Tone> = {
  waitlisted: "info",
  registered: "good",
  cancelled: "muted",
};
