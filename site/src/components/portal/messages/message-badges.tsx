import { cn } from "cn";
import { StatusWord } from "@/components/portal/rows";
import { KIND_LABELS, OUTCOME_LABELS, type MessageRow } from "@/lib/portal/messages/list";

/**
 * A message's kind, with what else sets it apart: a takedown stands out,
 * a staging test isn't real, and a serve request may have an outcome.
 */
export function MessageBadges({
  message,
  meta,
  className,
}: {
  message: Pick<MessageRow, "kind" | "env" | "outcome">;
  /** When it came in and who has it, after the kind. */
  meta?: string;
  className?: string;
}) {
  return (
    <span className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 text-sm", className)}>
      {message.kind === "takedown" ? (
        <>
          <StatusWord tone="destructive">Photo takedown</StatusWord>
          {meta && <span className="text-muted-foreground">{meta}</span>}
        </>
      ) : (
        <span className="text-muted-foreground">
          {[KIND_LABELS[message.kind], meta].filter(Boolean).join(" · ")}
        </span>
      )}
      {message.outcome && (
        <StatusWord tone={message.outcome === "placed" ? "good" : "muted"}>{OUTCOME_LABELS[message.outcome]}</StatusWord>
      )}
      {message.env === "staging" && <StatusWord tone="info">Staging test</StatusWord>}
    </span>
  );
}
