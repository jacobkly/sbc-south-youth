import { PillLinks, TextLinks } from "@/components/portal/view-links";
import {
  KIND_LABELS,
  MESSAGE_KINDS,
  MESSAGE_TABS,
  messagesHref,
  TAB_LABELS,
  type MessageFilters,
  type MessageTab,
} from "@/lib/portal/messages/list";

/** New, In progress, and Handled, each with how many it holds. */
export function MessageTabs({
  filters,
  counts,
}: {
  filters: MessageFilters;
  counts: Record<MessageTab, number> | null;
}) {
  return (
    <TextLinks
      label="Status"
      links={MESSAGE_TABS.map((tab) => ({
        key: tab,
        href: messagesHref(filters, { tab }),
        label: TAB_LABELS[tab],
        current: tab === filters.tab,
        count: counts?.[tab],
      }))}
    />
  );
}

/** Every kind, or one form's messages. */
export function MessageKindChips({ filters }: { filters: MessageFilters }) {
  const kinds = ["all", ...MESSAGE_KINDS] as const;
  return (
    <PillLinks
      label="Kind of message"
      links={kinds.map((kind) => ({
        key: kind,
        href: messagesHref(filters, { kind }),
        label: kind === "all" ? "All" : KIND_LABELS[kind],
        current: kind === filters.kind,
      }))}
    />
  );
}
