import { StatusWord } from "@/components/portal/rows";
import type { PostRow } from "@/lib/portal/posts/list";

/** What sets a heads-up apart: on Home now, a change of plans, or pinned. */
export function PostBadges({ post, onHome = false }: { post: Pick<PostRow, "tone" | "pinned">; onHome?: boolean }) {
  if (!onHome && post.tone !== "cancellation" && !post.pinned) return null;
  return (
    <span className="flex flex-wrap gap-x-5 gap-y-1">
      {onHome && <StatusWord tone="good">On Home</StatusWord>}
      {post.tone === "cancellation" && <StatusWord tone="destructive">Change of plans</StatusWord>}
      {post.pinned && <StatusWord tone="muted">Pinned</StatusWord>}
    </span>
  );
}
