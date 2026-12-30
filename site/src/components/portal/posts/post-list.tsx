import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "cn";
import { ROW, ROW_DETAIL, ROW_PRESS, ROW_TITLE } from "@/components/portal/rows";
import { whenLabel, type PostRow } from "@/lib/portal/posts/list";
import { PostBadges } from "./post-badges";

/**
 * One group of heads-ups, each opening its own page. Nothing at all when the
 * group is empty. On a PC the groups flow down two columns, and padding, not
 * margins, spaces them, since a margin at the top of a column can be dropped.
 */
export function PostSection({
  id,
  title,
  description,
  posts,
  now,
  onHome = false,
}: {
  id: string;
  title: string;
  description: string;
  posts: PostRow[];
  now: Date;
  /** The first live heads-up is the one Home shows. */
  onHome?: boolean;
}) {
  if (posts.length === 0) return null;
  return (
    <section aria-labelledby={`${id}-heading`} className="break-inside-avoid space-y-4 pb-12 last:pb-0">
      <div className="space-y-1">
        <h2 id={`${id}-heading`} className="section-title flex items-baseline gap-2">
          {title}
          <span className="text-base font-normal text-muted-foreground tabular-nums">{posts.length}</span>
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <ul>
        {posts.map((post, index) => (
          <li key={post.id}>
            <Link href={`/posts/${post.id}`} className={cn(ROW, ROW_PRESS)}>
              <span className="min-w-0 flex-1 space-y-1">
                <span className={cn("line-clamp-2 text-pretty", ROW_TITLE)}>{post.title}</span>
                {post.body && <span className={cn("line-clamp-1", ROW_DETAIL)}>{post.body}</span>}
                <span className={cn("block", ROW_DETAIL)}>{whenLabel(post, now)}</span>
                <PostBadges post={post} onHome={onHome && index === 0} />
              </span>
              <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
