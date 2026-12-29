import type { Announcement } from "@/lib/content/types";
import { Photo } from "./photo";
import { TextLink } from "./text-link";

export type NoticePost = Pick<Announcement, "title" | "body" | "photo" | "changeOfPlans" | "cta">;

/** A heads-up as plain words. A night that's off or moved says so first. */
export function Notice({ post }: { post: NoticePost }) {
  return (
    <article className="max-w-[34em]">
      {post.photo && (
        <Photo photo={post.photo} art="room" sizes="(min-width: 768px) 40vw, 100vw" className="mb-5 aspect-3/2" />
      )}
      {post.changeOfPlans && <p className="mb-1 font-semibold text-accent">Change of plans</p>}
      <h3 className="text-h3">{post.title}</h3>
      <p className="mt-2 whitespace-pre-line text-muted">{post.body}</p>
      {post.cta && (
        <TextLink href={post.cta.href} className="mt-1">
          {post.cta.label}
        </TextLink>
      )}
    </article>
  );
}
