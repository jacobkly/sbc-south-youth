import { TextLinks } from "@/components/portal/view-links";

const KINDS = [
  { href: "/posts", label: "Heads-ups" },
  { href: "/events", label: "Events" },
  { href: "/calendar", label: "Calendar" },
] as const;

/** Switches Posts between heads-ups, events, and the calendar, which share its place in the navigation. */
export function PostKinds({ current }: { current: (typeof KINDS)[number]["href"] }) {
  return (
    <TextLinks
      label="Posts"
      links={KINDS.map(({ href, label }) => ({ key: href, href, label, current: href === current }))}
    />
  );
}
