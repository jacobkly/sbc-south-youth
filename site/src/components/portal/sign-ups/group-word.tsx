import { StatusWord, type Tone } from "@/components/portal/rows";
import { GROUP_LABELS, type Group } from "@/lib/portal/sign-ups/list";

const TONES: Record<Group, Tone> = {
  check: "review",
  owes: "pay",
  paid: "good",
  going: "good",
  unpaid: "muted",
  waitlisted: "info",
  cancelled: "muted",
};

/** Where someone's sign-up stands. A hollow dot is someone who hasn't said how they're paying. */
export function GroupWord({ group }: { group: Group }) {
  return (
    <StatusWord tone={TONES[group]} hollow={group === "unpaid"}>
      {GROUP_LABELS[group]}
    </StatusWord>
  );
}
