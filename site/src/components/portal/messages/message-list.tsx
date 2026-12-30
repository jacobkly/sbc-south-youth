import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "cn";
import { ROW, ROW_PRESS, ROW_TITLE } from "@/components/portal/rows";
import { messagePreview, type MessageRow } from "@/lib/portal/messages/list";
import { when } from "@/lib/portal/posts/list";
import { MessageBadges } from "./message-badges";

/** Who has a message or closed it, as the list says it. */
export type People = { names: ReadonlyMap<string, string>; meId: string };

function personName(id: string, { names, meId }: People, you = "You"): string {
  return id === meId ? you : (names.get(id) ?? "Someone");
}

/** When it came in and who has it, or when it was closed and by whom. */
function metaLine(message: MessageRow, now: Date, people: People): string {
  if (message.handled_at) {
    const verb = message.status === "spam" ? "Marked as spam" : "Handled";
    const by = message.handled_by ? ` by ${personName(message.handled_by, people, "you")}` : "";
    return `${verb} ${when(message.handled_at, now)}${by}`;
  }
  const came = `Came in ${when(message.created_at, now)}`;
  if (!message.assigned_to) return came;
  const who = personName(message.assigned_to, people);
  return `${came} · ${who === "You" ? "You have it" : `${who} has it`}`;
}

/**
 * Messages, each opening its own page. On a wide list, who sent it and where
 * it stands sit on the left, and what they wrote fills the rest of the row.
 */
export function MessageRows({ messages, now, people }: { messages: MessageRow[]; now: Date; people: People }) {
  return (
    <ul className="space-y-1">
      {messages.map((message) => (
        <li key={message.id}>
          <Link href={`/messages/${message.id}`} className={cn(ROW, ROW_PRESS, "items-start")}>
            {message.status === "new" && (
              <span className="mt-2.5 size-2 shrink-0 rounded-full bg-review">
                <span className="sr-only">New</span>
              </span>
            )}
            <span className="grid min-w-0 flex-1 gap-y-1 @4xl/main:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] @4xl/main:gap-x-8">
              <span className={cn("truncate", message.status === "new" ? ROW_TITLE : "text-[1.0625rem] font-medium")}>
                {message.name}
              </span>
              <span className="line-clamp-2 break-words @4xl/main:col-start-2 @4xl/main:row-span-2 @4xl/main:row-start-1">
                {messagePreview(message)}
              </span>
              <MessageBadges
                message={message}
                meta={metaLine(message, now, people)}
                className="@4xl/main:col-start-1 @4xl/main:row-start-2"
              />
            </span>
            <ChevronRightIcon className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A group of messages under its own heading. Nothing at all when the group is empty. */
export function MessageSection({
  id,
  title,
  description,
  count,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  count: number;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <div className="space-y-1">
        <h2 id={`${id}-heading`} className="section-title flex items-baseline gap-2">
          {title}
          <span className="text-base font-normal text-muted-foreground tabular-nums">{count}</span>
        </h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
