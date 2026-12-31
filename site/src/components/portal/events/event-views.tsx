import { TextLinks } from "@/components/portal/view-links";
import { signUpsHref } from "@/lib/portal/sign-ups/list";

/** An event's two sides for owners: what it is, and who signed up. Only an event that takes sign-ups has both. */
export function EventViews({ id, current }: { id: string; current: "details" | "sign-ups" }) {
  return (
    <TextLinks
      label="This event"
      links={[
        { key: "details", href: `/events/${id}`, label: "Details", current: current === "details" },
        { key: "sign-ups", href: signUpsHref(id), label: "Sign-ups", current: current === "sign-ups" },
      ]}
    />
  );
}
