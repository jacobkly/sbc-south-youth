import { TextLinks } from "@/components/portal/view-links";

const KINDS = [
  { href: "/events", label: "Events" },
  { href: "/calendar", label: "Calendar" },
] as const;

/** Switches Events between its list and the calendar, which share its place in the navigation. */
export function EventKinds({ current }: { current: (typeof KINDS)[number]["href"] }) {
  return (
    <TextLinks
      label="Events"
      links={KINDS.map(({ href, label }) => ({ key: href, href, label, current: href === current }))}
    />
  );
}
