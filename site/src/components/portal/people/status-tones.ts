import type { Tone } from "@/components/portal/rows";
import type { PersonStatus } from "@/lib/portal/people/list";

/** The color of each status word. Active people don't get one. */
export const STATUS_TONES: Record<Exclude<PersonStatus, "active">, Tone> = {
  invited: "info",
  removed: "destructive",
  no_access: "muted",
};
